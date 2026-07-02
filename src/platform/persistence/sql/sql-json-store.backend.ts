import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { DatabaseProvider, DatabaseSslMode } from '@/platform/config/env.schema';
import type { JsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import type { JsonStoreProvider } from '@/platform/persistence/types/json-store-provider.type';

type SqlValue = string | number | boolean | null;
type JsonStoreRecord = Readonly<object>;
type UnknownRecord = Readonly<Record<string, unknown>>;

export const sqlJsonStoreSchemaVersion = 1;

export interface SqlJsonStoreSchemaInfo {
	readonly version: number;
	readonly initializedAt: string;
	readonly updatedAt: string;
	readonly migrationCount: number;
}

export interface SqlJsonStoreCollectionMetadata {
	readonly name: JsonStoreCollectionKey;
	readonly exists: boolean;
	readonly itemCount: number;
	readonly sizeBytes: number;
	readonly updatedAt: string | null;
}

export interface SqlJsonStoreCollectionReplacement {
	readonly key: JsonStoreCollectionKey;
	readonly records: readonly JsonStoreRecord[];
}

export interface SqlJsonStoreBackend {
	readonly provider: Exclude<JsonStoreProvider, 'local-json-files'>;
	readonly location: string;
	initialize(): Promise<void>;
	readCollection<TRecord extends JsonStoreRecord>(
		key: JsonStoreCollectionKey,
	): Promise<readonly TRecord[]>;
	replaceCollection<TRecord extends JsonStoreRecord>(
		key: JsonStoreCollectionKey,
		records: readonly TRecord[],
	): Promise<void>;
	replaceCollections(replacements: readonly SqlJsonStoreCollectionReplacement[]): Promise<void>;
	listCollectionMetadata(
		collections: readonly JsonStoreCollectionKey[],
	): Promise<readonly SqlJsonStoreCollectionMetadata[]>;
	getSchemaInfo(): Promise<SqlJsonStoreSchemaInfo>;
	close(): Promise<void>;
}

export interface SqlJsonStorePostgresOptions {
	readonly poolMax: number;
	readonly connectionTimeoutMs: number;
	readonly idleTimeoutMs: number;
	readonly sslMode: DatabaseSslMode;
}

export interface SqlJsonStoreBackendOptions {
	readonly provider: DatabaseProvider;
	readonly databaseUrl: string;
	readonly workingDirectory: string;
	readonly postgresql: SqlJsonStorePostgresOptions;
}

export async function createSqlJsonStoreBackend(
	options: SqlJsonStoreBackendOptions,
): Promise<SqlJsonStoreBackend> {
	if (options.provider === 'sqlite') {
		const backend = await createSqliteBackend(options.databaseUrl, options.workingDirectory);
		await initializeBackend(backend);
		return backend;
	}

	const backend = await createPostgresBackend(options.databaseUrl, options.postgresql);
	await initializeBackend(backend);
	return backend;
}

async function initializeBackend(backend: SqlJsonStoreBackend): Promise<void> {
	try {
		await backend.initialize();
	} catch (error) {
		await backend.close().catch(() => undefined);
		throw new Error(
			`Failed to initialize ${backend.provider} SQL JSON collection store at ${backend.location}: ${readErrorMessage(error)}`,
			{ cause: error },
		);
	}
}

class SqliteJsonStoreBackend implements SqlJsonStoreBackend {
	readonly provider = 'sqlite' as const;
	readonly location: string;

	constructor(
		private readonly database: SqliteDatabase,
		location: string,
	) {
		this.location = location;
	}

	async initialize(): Promise<void> {
		this.database.exec(`
			CREATE TABLE IF NOT EXISTS schematica_json_store_metadata (
				key TEXT PRIMARY KEY,
				value TEXT NOT NULL,
				updated_at TEXT NOT NULL
			);

			CREATE TABLE IF NOT EXISTS schematica_json_store_collections (
				name TEXT PRIMARY KEY,
				version INTEGER NOT NULL,
				updated_at TEXT NOT NULL
			);

			CREATE TABLE IF NOT EXISTS schematica_json_store_records (
				collection_name TEXT NOT NULL,
				position INTEGER NOT NULL,
				record_identity TEXT NOT NULL,
				record_json TEXT NOT NULL,
				updated_at TEXT NOT NULL,
				PRIMARY KEY (collection_name, position),
				FOREIGN KEY (collection_name)
					REFERENCES schematica_json_store_collections(name)
					ON DELETE CASCADE
			);

			CREATE INDEX IF NOT EXISTS schematica_json_store_records_identity_idx
				ON schematica_json_store_records(collection_name, record_identity);
		`);
		await this.ensureSchemaMetadata();
	}

	async readCollection<TRecord extends JsonStoreRecord>(
		key: JsonStoreCollectionKey,
	): Promise<readonly TRecord[]> {
		const rows = this.database.all(
			'SELECT record_json FROM schematica_json_store_records WHERE collection_name = ? ORDER BY position ASC',
			[key.toString()],
		);
		return rows.map((row) =>
			parseStoredRecord<TRecord>(readRequiredString(row, 'record_json')),
		);
	}

	async replaceCollection<TRecord extends JsonStoreRecord>(
		key: JsonStoreCollectionKey,
		records: readonly TRecord[],
	): Promise<void> {
		await this.replaceCollections([{ key, records }]);
	}

	async replaceCollections(
		replacements: readonly SqlJsonStoreCollectionReplacement[],
	): Promise<void> {
		if (replacements.length === 0) return;
		const now = new Date().toISOString();
		this.database.exec('BEGIN IMMEDIATE');
		try {
			for (const replacement of replacements) {
				this.replaceCollectionRows(replacement.key.toString(), replacement.records, now);
			}
			this.database.exec('COMMIT');
		} catch (error) {
			this.database.exec('ROLLBACK');
			throw error;
		}
	}

	async listCollectionMetadata(
		collections: readonly JsonStoreCollectionKey[],
	): Promise<readonly SqlJsonStoreCollectionMetadata[]> {
		return collections.map((collection) => {
			const row = this.database.get(
				`SELECT c.updated_at,
					COUNT(r.position) AS item_count,
					COALESCE(SUM(LENGTH(r.record_json)), 0) AS size_bytes
				 FROM schematica_json_store_collections c
				 LEFT JOIN schematica_json_store_records r ON r.collection_name = c.name
				 WHERE c.name = ?
				 GROUP BY c.name, c.updated_at`,
				[collection.toString()],
			);
			if (row === undefined) {
				return {
					name: collection,
					exists: false,
					itemCount: 0,
					sizeBytes: 0,
					updatedAt: null,
				};
			}

			return {
				name: collection,
				exists: true,
				itemCount: readNumber(row, 'item_count'),
				sizeBytes: readNumber(row, 'size_bytes'),
				updatedAt: readNullableString(row, 'updated_at'),
			};
		});
	}

	private replaceCollectionRows(
		collectionName: string,
		records: readonly JsonStoreRecord[],
		updatedAt: string,
	): void {
		this.database.run(
			`INSERT INTO schematica_json_store_collections(name, version, updated_at)
			 VALUES (?, 1, ?)
			 ON CONFLICT(name) DO UPDATE SET version = 1, updated_at = excluded.updated_at`,
			[collectionName, updatedAt],
		);
		this.database.run('DELETE FROM schematica_json_store_records WHERE collection_name = ?', [
			collectionName,
		]);
		for (const [index, record] of records.entries()) {
			this.database.run(
				`INSERT INTO schematica_json_store_records(
					collection_name,
					position,
					record_identity,
					record_json,
					updated_at
				) VALUES (?, ?, ?, ?, ?)`,
				[
					collectionName,
					index,
					recordIdentity(collectionName, record),
					JSON.stringify(record),
					updatedAt,
				],
			);
		}
	}

	async getSchemaInfo(): Promise<SqlJsonStoreSchemaInfo> {
		return readSchemaInfo(await this.readMetadata());
	}

	async close(): Promise<void> {
		this.database.close();
	}

	private async ensureSchemaMetadata(): Promise<void> {
		const metadata = await this.readMetadata();
		const existingVersion = metadata.get('schema.version');
		if (existingVersion !== undefined) {
			assertSupportedSchemaVersion(Number(existingVersion));
			return;
		}

		const now = new Date().toISOString();
		this.writeMetadata('schema.version', String(sqlJsonStoreSchemaVersion), now);
		this.writeMetadata('schema.initializedAt', now, now);
		this.writeMetadata('schema.updatedAt', now, now);
		this.writeMetadata('schema.migrationCount', '0', now);
	}

	private async readMetadata(): Promise<ReadonlyMap<string, string>> {
		const rows = this.database.all(
			'SELECT key, value FROM schematica_json_store_metadata ORDER BY key ASC',
		);
		return new Map(
			rows.map((row) => [readRequiredString(row, 'key'), readRequiredString(row, 'value')]),
		);
	}

	private writeMetadata(key: string, value: string, updatedAt: string): void {
		this.database.run(
			`INSERT INTO schematica_json_store_metadata(key, value, updated_at)
			 VALUES (?, ?, ?)
			 ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
			[key, value, updatedAt],
		);
	}
}

class PostgresJsonStoreBackend implements SqlJsonStoreBackend {
	readonly provider = 'postgresql' as const;
	readonly location: string;

	constructor(
		private readonly pool: PgPool,
		databaseUrl: string,
	) {
		this.location = databaseUrl;
	}

	async initialize(): Promise<void> {
		await this.pool.query('SELECT 1');
		await this.pool.query(`
			CREATE TABLE IF NOT EXISTS schematica_json_store_metadata (
				key TEXT PRIMARY KEY,
				value TEXT NOT NULL,
				updated_at TEXT NOT NULL
			);

			CREATE TABLE IF NOT EXISTS schematica_json_store_collections (
				name TEXT PRIMARY KEY,
				version INTEGER NOT NULL,
				updated_at TEXT NOT NULL
			);

			CREATE TABLE IF NOT EXISTS schematica_json_store_records (
				collection_name TEXT NOT NULL REFERENCES schematica_json_store_collections(name) ON DELETE CASCADE,
				position INTEGER NOT NULL,
				record_identity TEXT NOT NULL,
				record_json JSONB NOT NULL,
				updated_at TEXT NOT NULL,
				PRIMARY KEY (collection_name, position)
			);

			CREATE INDEX IF NOT EXISTS schematica_json_store_records_identity_idx
				ON schematica_json_store_records(collection_name, record_identity);
		`);
		await this.ensureSchemaMetadata();
	}

	async readCollection<TRecord extends JsonStoreRecord>(
		key: JsonStoreCollectionKey,
	): Promise<readonly TRecord[]> {
		const result = await this.pool.query(
			'SELECT record_json FROM schematica_json_store_records WHERE collection_name = $1 ORDER BY position ASC',
			[key.toString()],
		);
		return result.rows.map((row) => parseStoredRecord<TRecord>(row.record_json));
	}

	async replaceCollection<TRecord extends JsonStoreRecord>(
		key: JsonStoreCollectionKey,
		records: readonly TRecord[],
	): Promise<void> {
		await this.replaceCollections([{ key, records }]);
	}

	async replaceCollections(
		replacements: readonly SqlJsonStoreCollectionReplacement[],
	): Promise<void> {
		if (replacements.length === 0) return;
		const client = await this.pool.connect();
		const now = new Date().toISOString();
		try {
			await client.query('BEGIN');
			for (const replacement of replacements) {
				await this.replaceCollectionRows(
					client,
					replacement.key.toString(),
					replacement.records,
					now,
				);
			}
			await client.query('COMMIT');
		} catch (error) {
			await client.query('ROLLBACK');
			throw error;
		} finally {
			client.release();
		}
	}

	async listCollectionMetadata(
		collections: readonly JsonStoreCollectionKey[],
	): Promise<readonly SqlJsonStoreCollectionMetadata[]> {
		const results: SqlJsonStoreCollectionMetadata[] = [];
		for (const collection of collections) {
			const result = await this.pool.query(
				`SELECT c.updated_at,
					COUNT(r.position)::int AS item_count,
					COALESCE(SUM(octet_length(r.record_json::text)), 0)::int AS size_bytes
				 FROM schematica_json_store_collections c
				 LEFT JOIN schematica_json_store_records r ON r.collection_name = c.name
				 WHERE c.name = $1
				 GROUP BY c.name, c.updated_at`,
				[collection.toString()],
			);
			const row = result.rows[0];
			if (row === undefined) {
				results.push({
					name: collection,
					exists: false,
					itemCount: 0,
					sizeBytes: 0,
					updatedAt: null,
				});
				continue;
			}
			results.push({
				name: collection,
				exists: true,
				itemCount: readNumber(row, 'item_count'),
				sizeBytes: readNumber(row, 'size_bytes'),
				updatedAt: readNullableString(row, 'updated_at'),
			});
		}
		return results;
	}

	private async replaceCollectionRows(
		client: PgClient,
		collectionName: string,
		records: readonly JsonStoreRecord[],
		updatedAt: string,
	): Promise<void> {
		await client.query(
			`INSERT INTO schematica_json_store_collections(name, version, updated_at)
			 VALUES ($1, 1, $2)
			 ON CONFLICT(name) DO UPDATE SET version = 1, updated_at = EXCLUDED.updated_at`,
			[collectionName, updatedAt],
		);
		await client.query('DELETE FROM schematica_json_store_records WHERE collection_name = $1', [
			collectionName,
		]);
		for (const [index, record] of records.entries()) {
			await client.query(
				`INSERT INTO schematica_json_store_records(
					collection_name,
					position,
					record_identity,
					record_json,
					updated_at
				) VALUES ($1, $2, $3, $4::jsonb, $5)`,
				[
					collectionName,
					index,
					recordIdentity(collectionName, record),
					JSON.stringify(record),
					updatedAt,
				],
			);
		}
	}

	async getSchemaInfo(): Promise<SqlJsonStoreSchemaInfo> {
		return readSchemaInfo(await this.readMetadata());
	}

	async close(): Promise<void> {
		await this.pool.end();
	}

	private async ensureSchemaMetadata(): Promise<void> {
		const metadata = await this.readMetadata();
		const existingVersion = metadata.get('schema.version');
		if (existingVersion !== undefined) {
			assertSupportedSchemaVersion(Number(existingVersion));
			return;
		}

		const now = new Date().toISOString();
		await this.writeMetadata('schema.version', String(sqlJsonStoreSchemaVersion), now);
		await this.writeMetadata('schema.initializedAt', now, now);
		await this.writeMetadata('schema.updatedAt', now, now);
		await this.writeMetadata('schema.migrationCount', '0', now);
	}

	private async readMetadata(): Promise<ReadonlyMap<string, string>> {
		const result = await this.pool.query(
			'SELECT key, value FROM schematica_json_store_metadata ORDER BY key ASC',
		);
		return new Map(
			result.rows.map((row) => [
				readRequiredString(row, 'key'),
				readRequiredString(row, 'value'),
			]),
		);
	}

	private async writeMetadata(key: string, value: string, updatedAt: string): Promise<void> {
		await this.pool.query(
			`INSERT INTO schematica_json_store_metadata(key, value, updated_at)
			 VALUES ($1, $2, $3)
			 ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at`,
			[key, value, updatedAt],
		);
	}
}

interface SqliteDatabase {
	exec(sql: string): void;
	run(sql: string, params?: readonly SqlValue[]): void;
	get(sql: string, params?: readonly SqlValue[]): UnknownRecord | undefined;
	all(sql: string, params?: readonly SqlValue[]): readonly UnknownRecord[];
	close(): void;
}

interface SqliteStatement {
	run(...params: readonly SqlValue[]): unknown;
	get(...params: readonly SqlValue[]): unknown;
	all(...params: readonly SqlValue[]): readonly unknown[];
}

interface PgQueryResult {
	readonly rows: readonly UnknownRecord[];
}

interface PgClient {
	query(sql: string, params?: readonly SqlValue[]): Promise<PgQueryResult>;
	release(): void;
}

interface PgPool {
	query(sql: string, params?: readonly SqlValue[]): Promise<PgQueryResult>;
	connect(): Promise<PgClient>;
	end(): Promise<void>;
}

function readSchemaInfo(metadata: ReadonlyMap<string, string>): SqlJsonStoreSchemaInfo {
	const version = Number(metadata.get('schema.version') ?? sqlJsonStoreSchemaVersion);
	assertSupportedSchemaVersion(version);
	const fallbackTimestamp = new Date(0).toISOString();
	return {
		version,
		initializedAt: metadata.get('schema.initializedAt') ?? fallbackTimestamp,
		updatedAt: metadata.get('schema.updatedAt') ?? fallbackTimestamp,
		migrationCount: Number(metadata.get('schema.migrationCount') ?? 0),
	};
}

function assertSupportedSchemaVersion(version: number): void {
	if (!Number.isInteger(version) || version < 1) {
		throw new Error(`Unsupported SQL JSON store schema version: ${String(version)}.`);
	}
	if (version > sqlJsonStoreSchemaVersion) {
		throw new Error(
			`SQL JSON store schema version ${String(version)} is newer than supported version ${String(sqlJsonStoreSchemaVersion)}.`,
		);
	}
}

async function createSqliteBackend(
	databaseUrl: string,
	workingDirectory: string,
): Promise<SqliteJsonStoreBackend> {
	const sqlitePath = resolveSqlitePath(databaseUrl, workingDirectory);
	if (sqlitePath !== ':memory:') {
		await mkdir(dirname(sqlitePath), { recursive: true });
	}

	const moduleName = isBunRuntime() ? 'bun:sqlite' : 'better-sqlite3';
	const sqliteModule = asRecord(await importSqliteModule(moduleName));
	const databaseConstructor = readConstructor(
		sqliteModule.default ?? sqliteModule.Database ?? sqliteModule.DatabaseSync,
		moduleName,
	);
	const rawDatabase = new databaseConstructor(sqlitePath);
	const database = createSqliteDatabaseAdapter(rawDatabase);
	return new SqliteJsonStoreBackend(database, sqlitePath);
}

async function createPostgresBackend(
	databaseUrl: string,
	options: SqlJsonStorePostgresOptions,
): Promise<PostgresJsonStoreBackend> {
	const pgModuleName = 'pg';
	const pgModule = asRecord(await import(pgModuleName));
	const poolConstructor = readConstructor(pgModule.Pool, 'pg');
	const pool = new poolConstructor({
		connectionString: databaseUrl,
		max: options.poolMax,
		connectionTimeoutMillis: options.connectionTimeoutMs,
		idleTimeoutMillis: options.idleTimeoutMs,
		ssl: buildPostgresSslConfig(options.sslMode),
	}) as unknown;
	return new PostgresJsonStoreBackend(assertPgPool(pool), redactConnectionString(databaseUrl));
}

function buildPostgresSslConfig(
	sslMode: DatabaseSslMode,
): false | { readonly rejectUnauthorized: boolean } {
	if (sslMode === 'disable') return false;
	return { rejectUnauthorized: sslMode === 'require' };
}

function createSqliteDatabaseAdapter(rawDatabase: unknown): SqliteDatabase {
	const database = asRecord(rawDatabase);
	const exec = readFunction(database.exec, 'sqlite database exec').bind(rawDatabase) as (
		sql: string,
	) => void;
	const close = readFunction(database.close, 'sqlite database close').bind(
		rawDatabase,
	) as () => void;

	const prepare =
		typeof database.prepare === 'function'
			? readFunction(database.prepare, 'sqlite database prepare').bind(rawDatabase)
			: null;
	const query =
		typeof database.query === 'function'
			? readFunction(database.query, 'sqlite database query').bind(rawDatabase)
			: null;

	const statementFor = (sql: string): SqliteStatement => {
		const statement = query === null ? prepare?.(sql) : query(sql);
		return assertSqliteStatement(statement, sql);
	};

	return {
		exec,
		run(sql, params = []) {
			statementFor(sql).run(...params);
		},
		get(sql, params = []) {
			const value = statementFor(sql).get(...params);
			return value === undefined ? undefined : asRecord(value);
		},
		all(sql, params = []) {
			return statementFor(sql)
				.all(...params)
				.map(asRecord);
		},
		close,
	};
}

function resolveSqlitePath(databaseUrl: string, workingDirectory: string): string {
	if (databaseUrl === ':memory:' || databaseUrl === 'file::memory:') return ':memory:';
	if (databaseUrl.startsWith('file:')) {
		const value = databaseUrl.slice('file:'.length);
		if (value.startsWith('//')) return fileURLToPath(databaseUrl);
		return resolve(workingDirectory, value);
	}
	return resolve(workingDirectory, databaseUrl);
}

function isBunRuntime(): boolean {
	return 'bun' in process.versions;
}

async function importSqliteModule(moduleName: 'bun:sqlite' | 'better-sqlite3'): Promise<unknown> {
	try {
		return await import(moduleName);
	} catch (error) {
		if (moduleName === 'better-sqlite3') {
			throw new Error(
				'SQLite persistence requires the better-sqlite3 dependency when running the compiled backend on Node. Run bun install after applying backend updates.',
				{ cause: error },
			);
		}
		throw error;
	}
}

function parseStoredRecord<TRecord extends JsonStoreRecord>(value: unknown): TRecord {
	const parsed = typeof value === 'string' ? (JSON.parse(value) as unknown) : value;
	if (!isRecord(parsed)) {
		throw new Error('SQL JSON store record must be a JSON object.');
	}
	return parsed as TRecord;
}

function recordIdentity(collectionName: string, record: JsonStoreRecord): string {
	const state = asRecord(record);
	const id = typeof state.id === 'string' ? state.id : null;
	if (id !== null) return id;

	if (collectionName === 'project-memberships') {
		return `${readString(state, 'projectId')}:${readString(state, 'userId')}`;
	}

	if (collectionName === 'api-documents') {
		return readString(state, 'projectId');
	}

	if (collectionName === 'api-document-revisions') {
		return `${readString(state, 'projectId')}:${String(state.revision ?? '')}`;
	}

	return JSON.stringify(record);
}

function readString(record: UnknownRecord, key: string): string {
	const value = record[key];
	return typeof value === 'string' ? value : '';
}

function readRequiredString(record: UnknownRecord, key: string): string {
	const value = record[key];
	if (typeof value !== 'string') {
		throw new Error(`Expected SQL row column ${key} to be a string.`);
	}
	return value;
}

function readNullableString(record: UnknownRecord, key: string): string | null {
	const value = record[key];
	return typeof value === 'string' ? value : null;
}

function readNumber(record: UnknownRecord, key: string): number {
	const value = record[key];
	if (typeof value === 'number') return value;
	if (typeof value === 'bigint') return Number(value);
	if (typeof value === 'string') return Number(value);
	return 0;
}

function asRecord(value: unknown): UnknownRecord {
	if (!isRecord(value)) {
		throw new Error('Expected object value.');
	}
	return value;
}

function isRecord(value: unknown): value is UnknownRecord {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readFunction(value: unknown, name: string): (...args: readonly unknown[]) => unknown {
	if (typeof value !== 'function') {
		throw new Error(`Expected ${name} to be a function.`);
	}
	return value as (...args: readonly unknown[]) => unknown;
}

function readConstructor(
	value: unknown,
	moduleName: string,
): new (...args: readonly unknown[]) => unknown {
	if (typeof value !== 'function') {
		throw new Error(`Expected ${moduleName} to expose a database constructor.`);
	}
	return value as new (...args: readonly unknown[]) => unknown;
}

function assertSqliteStatement(value: unknown, sql: string): SqliteStatement {
	const statement = asRecord(value);
	if (
		typeof statement.run !== 'function' ||
		typeof statement.get !== 'function' ||
		typeof statement.all !== 'function'
	) {
		throw new Error(`SQLite statement does not support run/get/all: ${sql}`);
	}
	return {
		run: statement.run.bind(value) as (...params: readonly SqlValue[]) => unknown,
		get: statement.get.bind(value) as (...params: readonly SqlValue[]) => unknown,
		all: statement.all.bind(value) as (...params: readonly SqlValue[]) => readonly unknown[],
	};
}

function assertPgPool(value: unknown): PgPool {
	const pool = asRecord(value);
	if (
		typeof pool.query !== 'function' ||
		typeof pool.connect !== 'function' ||
		typeof pool.end !== 'function'
	) {
		throw new Error('PostgreSQL pool does not support query/connect/end.');
	}
	return {
		query: pool.query.bind(value) as (
			sql: string,
			params?: readonly SqlValue[],
		) => Promise<PgQueryResult>,
		connect: pool.connect.bind(value) as () => Promise<PgClient>,
		end: pool.end.bind(value) as () => Promise<void>,
	};
}

function redactConnectionString(value: string): string {
	try {
		const url = new URL(value);
		if (url.password.length > 0) url.password = '***';
		if (url.username.length > 0) url.username = '***';
		return url.toString();
	} catch {
		return '<configured-postgresql-url>';
	}
}

function readErrorMessage(error: unknown): string {
	return error instanceof Error ? error.message : 'unknown startup error';
}
