import { mkdir, readFile, readdir, rename, stat, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

import { EnvService } from '../config/env.service';
import type { PersistenceDiagnosticsReader } from './persistence-diagnostics.port';
import type { JsonStoreCollectionKey } from './types/json-store-collection-key.type';
import { parseJsonStoreCollectionKey } from './types/json-store-collection-key.type';
import type { JsonStoreDiagnostics } from './types/json-store-diagnostics.interface';
import type { JsonStoreProvider } from './types/json-store-provider.type';
import { createSqlJsonStoreBackend } from './sql/sql-json-store.backend';
import type {
	SqlJsonStoreBackend,
	SqlJsonStoreCollectionReplacement,
} from './sql/sql-json-store.backend';
import type {
	JsonStoreCollectionCompactionResult,
	JsonStoreCollectionIntegrity,
	JsonStoreCompactionOptions,
	JsonStoreCompactionResult,
	JsonStoreIntegrityIssue,
	JsonStoreIntegrityReport,
} from './types/json-store-maintenance.interface';
import type { JsonStoreSnapshot } from './types/json-store-snapshot.interface';
import type {
	JsonStoreRestoreCollectionSummary,
	JsonStoreRestoreOptions,
	JsonStoreRestoreResult,
	JsonStoreSnapshotValidationIssue,
	JsonStoreSnapshotValidationResult,
	ParsedJsonStoreSnapshot,
} from './types/json-store-restore.interface';

type JsonStoreRecord = Readonly<object>;
type UnknownRecord = Readonly<Record<string, unknown>>;

const knownCollections = [
	'projects',
	'project-memberships',
	'api-documents',
	'api-document-revisions',
	'import-jobs',
	'export-jobs',
	'audit-events',
	'comment-threads',
	'project-notifications',
	'project-invitations',
	'api-environments',
	'auth-users',
	'auth-sessions',
	'auth-api-tokens',
].map(parseJsonStoreCollectionKey);

const knownCollectionNameSet = new Set(knownCollections.map((collection) => collection.toString()));

interface StoredCollectionFile {
	readonly version: 1;
	readonly updatedAt: string;
	readonly records: readonly JsonStoreRecord[];
}

/**
 * Platform-owned JSON collection store facade. Feature repositories persist state through this
 * service while use-cases still see only repository ports. The backend is selected from runtime
 * database configuration and currently supports SQL-backed collections plus the legacy file store.
 */
@Injectable()
export class JsonFileStoreService
	implements PersistenceDiagnosticsReader, OnModuleInit, OnModuleDestroy
{
	private readonly rootDir: string;
	private writeQueue: Promise<unknown> = Promise.resolve();
	private initialized = false;
	private sqlBackend: SqlJsonStoreBackend | null = null;

	constructor(private readonly env: EnvService) {
		this.rootDir = resolve(process.cwd(), this.env.localStateDir);
	}

	async onModuleInit(): Promise<void> {
		if (this.usesSqlBackend()) {
			this.sqlBackend = await createSqlJsonStoreBackend({
				provider: this.env.databaseProvider,
				databaseUrl: this.env.databaseUrl,
				workingDirectory: process.cwd(),
				postgresql: {
					poolMax: this.env.databasePoolMax,
					connectionTimeoutMs: this.env.databaseConnectionTimeoutMs,
					idleTimeoutMs: this.env.databaseIdleTimeoutMs,
					sslMode: this.env.databaseSslMode,
				},
			});
			this.initialized = true;
			return;
		}

		await mkdir(this.rootDir, { recursive: true });
		this.initialized = true;
	}

	async onModuleDestroy(): Promise<void> {
		await this.sqlBackend?.close();
	}

	async readCollection<TRecord extends JsonStoreRecord>(
		key: JsonStoreCollectionKey,
	): Promise<readonly TRecord[]> {
		const sqlBackend = this.getSqlBackend();
		if (sqlBackend !== null) return sqlBackend.readCollection<TRecord>(key);

		const file = await this.readCollectionFile(key);
		return file.records as readonly TRecord[];
	}

	async replaceCollection<TRecord extends JsonStoreRecord>(
		key: JsonStoreCollectionKey,
		records: readonly TRecord[],
	): Promise<void> {
		await this.enqueueWrite(async () => {
			const sqlBackend = this.getSqlBackend();
			if (sqlBackend !== null) {
				await sqlBackend.replaceCollection(key, records);
				return;
			}
			await this.writeCollectionFile(key, records);
		});
	}

	async mutateCollection<TRecord extends JsonStoreRecord>(
		key: JsonStoreCollectionKey,
		mutator: (records: readonly TRecord[]) => readonly TRecord[] | Promise<readonly TRecord[]>,
	): Promise<readonly TRecord[]> {
		return this.enqueueWrite(async () => {
			const current = await this.readCollection<TRecord>(key);
			const next = await mutator(current);
			const sqlBackend = this.getSqlBackend();
			if (sqlBackend !== null) {
				await sqlBackend.replaceCollection(key, next);
				return next;
			}
			await this.writeCollectionFile(key, next);
			return next;
		});
	}

	async checkIntegrity(): Promise<JsonStoreIntegrityReport> {
		const sqlBackend = this.getSqlBackend();
		if (sqlBackend !== null) return this.checkSqlIntegrity(sqlBackend);

		await mkdir(this.rootDir, { recursive: true });
		const collections = await Promise.all(
			knownCollections.map((collection) => this.inspectCollectionIntegrity(collection)),
		);
		const temporaryIssues = await this.inspectTemporaryFiles();
		const collectionIssues = collections.flatMap((collection) => collection.issues);
		const issues = [...collectionIssues, ...temporaryIssues];

		return {
			checkedAt: new Date().toISOString(),
			provider: this.storeProvider(),
			rootDir: this.storeLocation(),
			transactional: false,
			schemaVersion: null,
			schemaInitializedAt: null,
			schemaUpdatedAt: null,
			schemaMigrationCount: null,
			valid: issues.length === 0,
			collectionCount: collections.length,
			existingCollectionCount: collections.filter((collection) => collection.exists).length,
			recordCount: collections.reduce((total, collection) => total + collection.itemCount, 0),
			issueCount: issues.length,
			temporaryFileCount: temporaryIssues.length,
			collections,
			issues,
		};
	}

	async compact(options: JsonStoreCompactionOptions): Promise<JsonStoreCompactionResult> {
		const integrity = await this.checkIntegrity();
		const selectedCollectionNames = normalizeSelectedCollectionNames(options.collections);
		const selectedNameSet =
			selectedCollectionNames === null ? null : new Set(selectedCollectionNames);
		const collections: JsonStoreCollectionCompactionResult[] = [];

		for (const collection of integrity.collections) {
			if (selectedNameSet !== null && !selectedNameSet.has(collection.name.toString())) {
				collections.push({
					name: collection.name,
					exists: collection.exists,
					compacted: false,
					skippedReason: 'Collection was not selected for compaction.',
					beforeCount: collection.itemCount + collection.malformedRecordCount,
					afterCount: collection.itemCount,
					removedMalformedRecordCount: 0,
					duplicateIdentityCount: collection.duplicateIdentityCount,
				});
				continue;
			}

			if (!collection.exists) {
				collections.push({
					name: collection.name,
					exists: false,
					compacted: false,
					skippedReason: 'Collection file does not exist yet.',
					beforeCount: 0,
					afterCount: 0,
					removedMalformedRecordCount: 0,
					duplicateIdentityCount: 0,
				});
				continue;
			}

			if (hasBlockingIntegrityIssue(collection)) {
				collections.push({
					name: collection.name,
					exists: true,
					compacted: false,
					skippedReason: 'Collection file is not parseable enough for safe compaction.',
					beforeCount: collection.itemCount + collection.malformedRecordCount,
					afterCount: collection.itemCount,
					removedMalformedRecordCount: 0,
					duplicateIdentityCount: collection.duplicateIdentityCount,
				});
				continue;
			}

			const records = await this.readCollection<UnknownRecord>(collection.name);
			if (!options.dryRun) {
				await this.replaceCollection(collection.name, records);
			}

			collections.push({
				name: collection.name,
				exists: true,
				compacted: true,
				skippedReason: null,
				beforeCount: collection.itemCount + collection.malformedRecordCount,
				afterCount: records.length,
				removedMalformedRecordCount: collection.malformedRecordCount,
				duplicateIdentityCount: collection.duplicateIdentityCount,
			});
		}

		return {
			compactedAt: new Date().toISOString(),
			provider: this.storeProvider(),
			rootDir: this.storeLocation(),
			dryRun: options.dryRun,
			collectionCount: collections.length,
			compactedCollectionCount: collections.filter((collection) => collection.compacted)
				.length,
			skippedCollectionCount: collections.filter((collection) => !collection.compacted)
				.length,
			beforeRecordCount: collections.reduce(
				(total, collection) => total + collection.beforeCount,
				0,
			),
			afterRecordCount: collections.reduce(
				(total, collection) => total + collection.afterCount,
				0,
			),
			removedMalformedRecordCount: collections.reduce(
				(total, collection) => total + collection.removedMalformedRecordCount,
				0,
			),
			duplicateIdentityCount: collections.reduce(
				(total, collection) => total + collection.duplicateIdentityCount,
				0,
			),
			integrity,
			collections,
		};
	}

	async validateSnapshot(value: unknown): Promise<JsonStoreSnapshotValidationResult> {
		const parsed = parseJsonStoreSnapshot(value);
		if (!parsed.valid) {
			return {
				valid: false,
				version: parsed.version,
				exportedAt: parsed.exportedAt,
				collectionCount: 0,
				recordCount: 0,
				collections: [],
				issues: parsed.issues,
			};
		}

		return this.buildRestorePreview(parsed.snapshot, { mode: 'merge', dryRun: true }, []);
	}

	async restoreSnapshot(
		value: unknown,
		options: JsonStoreRestoreOptions,
	): Promise<JsonStoreRestoreResult> {
		const parsed = parseJsonStoreSnapshot(value);
		if (!parsed.valid) {
			return {
				valid: false,
				version: parsed.version,
				exportedAt: parsed.exportedAt,
				collectionCount: 0,
				recordCount: 0,
				collections: [],
				issues: parsed.issues,
				mode: options.mode,
				dryRun: options.dryRun,
				restoredAt: new Date().toISOString(),
			};
		}

		const preview = await this.buildRestorePreview(parsed.snapshot, options, []);
		if (!preview.valid || options.dryRun) return preview;

		const sqlBackend = this.getSqlBackend();
		if (sqlBackend !== null) {
			await this.enqueueWrite(async () => {
				await this.restoreSqlSnapshot(sqlBackend, parsed.snapshot, options.mode);
			});
			return this.buildRestorePreview(parsed.snapshot, options, []);
		}

		for (const collection of parsed.snapshot.collections) {
			const key = parseJsonStoreCollectionKey(collection.name);
			if (options.mode === 'replace') {
				await this.replaceCollection(key, collection.records);
				continue;
			}

			await this.mutateCollection<UnknownRecord>(key, (existingRecords) =>
				mergeRecords(existingRecords, collection.records, collection.name),
			);
		}

		return this.buildRestorePreview(parsed.snapshot, options, []);
	}

	async getDiagnostics(): Promise<JsonStoreDiagnostics> {
		const sqlBackend = this.getSqlBackend();
		if (sqlBackend !== null) {
			const [collections, schemaInfo] = await Promise.all([
				sqlBackend.listCollectionMetadata(knownCollections),
				sqlBackend.getSchemaInfo(),
			]);
			return {
				provider: sqlBackend.provider,
				rootDir: sqlBackend.location,
				initialized: this.initialized,
				transactional: true,
				schemaVersion: schemaInfo.version,
				schemaInitializedAt: schemaInfo.initializedAt,
				schemaUpdatedAt: schemaInfo.updatedAt,
				schemaMigrationCount: schemaInfo.migrationCount,
				collections: collections.map((collection) => ({
					name: collection.name,
					itemCount: collection.itemCount,
					sizeBytes: collection.sizeBytes,
					updatedAt: collection.updatedAt,
				})),
			};
		}

		const collections = await Promise.all(
			knownCollections.map(async (collection) => {
				const path = this.collectionPath(collection);
				try {
					const [fileStat, file] = await Promise.all([
						stat(path),
						this.readCollectionFile(collection),
					]);
					return {
						name: collection,
						itemCount: file.records.length,
						sizeBytes: fileStat.size,
						updatedAt: file.updatedAt,
					};
				} catch (error) {
					if (isNodeErrorWithCode(error, 'ENOENT')) {
						return {
							name: collection,
							itemCount: 0,
							sizeBytes: 0,
							updatedAt: null,
						};
					}
					throw error;
				}
			}),
		);

		return {
			provider: 'local-json-files',
			rootDir: this.rootDir,
			initialized: this.initialized,
			transactional: false,
			schemaVersion: null,
			schemaInitializedAt: null,
			schemaUpdatedAt: null,
			schemaMigrationCount: null,
			collections,
		};
	}

	async exportSnapshot(): Promise<JsonStoreSnapshot> {
		const collections = await Promise.all(
			knownCollections.map(async (collection) => ({
				name: collection.toString(),
				records: await this.readCollection<UnknownRecord>(collection),
			})),
		);

		return {
			version: 1,
			exportedAt: new Date().toISOString(),
			collections,
		};
	}

	private async buildRestorePreview(
		snapshot: ParsedJsonStoreSnapshot,
		options: JsonStoreRestoreOptions,
		issues: readonly JsonStoreSnapshotValidationIssue[],
	): Promise<JsonStoreRestoreResult> {
		const collections = await Promise.all(
			snapshot.collections.map(async (collection) => {
				const existingRecords = await this.readCollection<UnknownRecord>(
					parseJsonStoreCollectionKey(collection.name),
				);
				const mergedRecords =
					options.mode === 'replace'
						? collection.records
						: mergeRecords(existingRecords, collection.records, collection.name);
				const existingKeys = new Set(
					existingRecords.map((record) => recordIdentity(collection.name, record)),
				);
				const incomingKeys = new Set(
					collection.records.map((record) => recordIdentity(collection.name, record)),
				);
				const insertedCount = Array.from(incomingKeys).filter(
					(key) => !existingKeys.has(key),
				).length;
				const replacedCount = Array.from(incomingKeys).filter((key) =>
					existingKeys.has(key),
				).length;

				return {
					name: collection.name,
					incomingCount: collection.records.length,
					existingCount: existingRecords.length,
					writtenCount: mergedRecords.length,
					insertedCount,
					replacedCount,
					skippedCount: 0,
				} satisfies JsonStoreRestoreCollectionSummary;
			}),
		);

		return {
			valid: issues.length === 0,
			version: snapshot.version,
			exportedAt: snapshot.exportedAt,
			collectionCount: snapshot.collections.length,
			recordCount: snapshot.collections.reduce(
				(total, collection) => total + collection.records.length,
				0,
			),
			collections,
			issues,
			mode: options.mode,
			dryRun: options.dryRun,
			restoredAt: new Date().toISOString(),
		};
	}

	private async restoreSqlSnapshot(
		backend: SqlJsonStoreBackend,
		snapshot: ParsedJsonStoreSnapshot,
		mode: JsonStoreRestoreOptions['mode'],
	): Promise<void> {
		const replacements = await Promise.all(
			snapshot.collections.map(
				async (collection): Promise<SqlJsonStoreCollectionReplacement> => {
					const key = parseJsonStoreCollectionKey(collection.name);
					if (mode === 'replace') {
						return { key, records: collection.records };
					}

					const existingRecords = await backend.readCollection<UnknownRecord>(key);
					return {
						key,
						records: mergeRecords(existingRecords, collection.records, collection.name),
					};
				},
			),
		);

		await backend.replaceCollections(replacements);
	}

	private async checkSqlIntegrity(
		backend: SqlJsonStoreBackend,
	): Promise<JsonStoreIntegrityReport> {
		const [metadata, schemaInfo] = await Promise.all([
			backend.listCollectionMetadata(knownCollections),
			backend.getSchemaInfo(),
		]);
		const collections = await Promise.all(
			metadata.map(async (collection) => {
				const records = await backend.readCollection<UnknownRecord>(collection.name);
				const issues = detectDuplicateRecordIdentities(collection.name.toString(), records);
				return this.buildCollectionIntegrity(
					collection.name,
					collection.exists,
					collection.sizeBytes,
					collection.updatedAt,
					records,
					issues,
				);
			}),
		);
		const issues = collections.flatMap((collection) => collection.issues);

		return {
			checkedAt: new Date().toISOString(),
			provider: backend.provider,
			rootDir: backend.location,
			transactional: true,
			schemaVersion: schemaInfo.version,
			schemaInitializedAt: schemaInfo.initializedAt,
			schemaUpdatedAt: schemaInfo.updatedAt,
			schemaMigrationCount: schemaInfo.migrationCount,
			valid: issues.length === 0,
			collectionCount: collections.length,
			existingCollectionCount: collections.filter((collection) => collection.exists).length,
			recordCount: collections.reduce((total, collection) => total + collection.itemCount, 0),
			issueCount: issues.length,
			temporaryFileCount: 0,
			collections,
			issues,
		};
	}

	private getSqlBackend(): SqlJsonStoreBackend | null {
		return this.sqlBackend;
	}

	private usesSqlBackend(): boolean {
		return this.env.databaseProvider === 'sqlite' || this.env.databaseProvider === 'postgresql';
	}

	private storeProvider(): JsonStoreProvider {
		return this.sqlBackend?.provider ?? 'local-json-files';
	}

	private storeLocation(): string {
		return this.sqlBackend?.location ?? this.rootDir;
	}

	private async inspectCollectionIntegrity(
		key: JsonStoreCollectionKey,
	): Promise<JsonStoreCollectionIntegrity> {
		const path = this.collectionPath(key);
		try {
			const [fileStat, content] = await Promise.all([stat(path), readFile(path, 'utf8')]);
			const parsed = parseJsonValue(content);
			if (!parsed.valid) {
				const issue: JsonStoreIntegrityIssue = {
					code: 'INVALID_JSON',
					message: 'Collection file is not valid JSON.',
					collectionName: key.toString(),
					recordIndex: null,
					fileName: `${key}.json`,
				};
				return this.buildCollectionIntegrity(key, true, fileStat.size, null, [], [issue]);
			}

			const issues: JsonStoreIntegrityIssue[] = [];
			if (
				!isRecord(parsed.value) ||
				parsed.value.version !== 1 ||
				!Array.isArray(parsed.value.records)
			) {
				issues.push({
					code: 'INVALID_COLLECTION_FILE',
					message:
						'Collection file must be an object with version 1 and a records array.',
					collectionName: key.toString(),
					recordIndex: null,
					fileName: `${key}.json`,
				});
				return this.buildCollectionIntegrity(key, true, fileStat.size, null, [], issues);
			}

			const validRecords: UnknownRecord[] = [];
			for (const [index, record] of parsed.value.records.entries()) {
				if (isRecord(record)) {
					validRecords.push(record);
					continue;
				}

				issues.push({
					code: 'INVALID_RECORD',
					message: 'Collection record is not a JSON object.',
					collectionName: key.toString(),
					recordIndex: index,
					fileName: `${key}.json`,
				});
			}

			const duplicateIssues = detectDuplicateRecordIdentities(key.toString(), validRecords);
			issues.push(...duplicateIssues);

			return this.buildCollectionIntegrity(
				key,
				true,
				fileStat.size,
				typeof parsed.value.updatedAt === 'string' ? parsed.value.updatedAt : null,
				validRecords,
				issues,
			);
		} catch (error) {
			if (isNodeErrorWithCode(error, 'ENOENT')) {
				return this.buildCollectionIntegrity(key, false, 0, null, [], []);
			}
			throw error;
		}
	}

	private buildCollectionIntegrity(
		key: JsonStoreCollectionKey,
		exists: boolean,
		sizeBytes: number,
		updatedAt: string | null,
		records: readonly UnknownRecord[],
		issues: readonly JsonStoreIntegrityIssue[],
	): JsonStoreCollectionIntegrity {
		return {
			name: key,
			exists,
			valid: issues.length === 0,
			itemCount: records.length,
			malformedRecordCount: issues.filter((issue) => issue.code === 'INVALID_RECORD').length,
			duplicateIdentityCount: issues.filter(
				(issue) => issue.code === 'DUPLICATE_RECORD_IDENTITY',
			).length,
			sizeBytes,
			updatedAt,
			issues,
		};
	}

	private async inspectTemporaryFiles(): Promise<readonly JsonStoreIntegrityIssue[]> {
		try {
			const entries = await readdir(this.rootDir, { withFileTypes: true });
			return entries
				.filter((entry) => entry.isFile() && entry.name.endsWith('.tmp'))
				.map((entry) => ({
					code: 'ORPHAN_TEMPORARY_FILE' as const,
					message: 'Temporary JSON store file was left behind by an interrupted write.',
					collectionName: null,
					recordIndex: null,
					fileName: entry.name,
				}));
		} catch (error) {
			if (isNodeErrorWithCode(error, 'ENOENT')) return [];
			throw error;
		}
	}

	private async enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
		const next = this.writeQueue.then(task, task);
		this.writeQueue = next.catch(() => undefined);
		return next;
	}

	private async readCollectionFile(key: JsonStoreCollectionKey): Promise<StoredCollectionFile> {
		try {
			const content = await readFile(this.collectionPath(key), 'utf8');
			const parsed = JSON.parse(content) as unknown;
			return parseStoredCollectionFile(parsed);
		} catch (error) {
			if (isNodeErrorWithCode(error, 'ENOENT')) {
				return { version: 1, updatedAt: new Date(0).toISOString(), records: [] };
			}
			throw error;
		}
	}

	private async writeCollectionFile<TRecord extends JsonStoreRecord>(
		key: JsonStoreCollectionKey,
		records: readonly TRecord[],
	): Promise<void> {
		const targetPath = this.collectionPath(key);
		await mkdir(dirname(targetPath), { recursive: true });
		const payload: StoredCollectionFile = {
			version: 1,
			updatedAt: new Date().toISOString(),
			records,
		};
		const temporaryPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
		await writeFile(temporaryPath, `${JSON.stringify(payload, null, 2)}\n`);
		await rename(temporaryPath, targetPath);
	}

	private collectionPath(key: JsonStoreCollectionKey): string {
		return resolve(this.rootDir, `${key}.json`);
	}
}

function parseStoredCollectionFile(value: unknown): StoredCollectionFile {
	if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.records)) {
		throw new Error('Invalid JSON store collection file.');
	}

	return {
		version: 1,
		updatedAt:
			typeof value.updatedAt === 'string' ? value.updatedAt : new Date(0).toISOString(),
		records: value.records.filter(isRecord),
	};
}

function isRecord(value: unknown): value is UnknownRecord {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNodeErrorWithCode(error: unknown, code: string): error is NodeJS.ErrnoException {
	return error instanceof Error && 'code' in error && error.code === code;
}

interface ParsedSnapshotFailure {
	readonly valid: false;
	readonly version: number | null;
	readonly exportedAt: string | null;
	readonly issues: readonly JsonStoreSnapshotValidationIssue[];
}

interface ParsedSnapshotSuccess {
	readonly valid: true;
	readonly version: 1;
	readonly exportedAt: string;
	readonly snapshot: ParsedJsonStoreSnapshot;
}

function parseJsonStoreSnapshot(value: unknown): ParsedSnapshotFailure | ParsedSnapshotSuccess {
	const issues: JsonStoreSnapshotValidationIssue[] = [];
	if (!isRecord(value)) {
		return {
			valid: false,
			version: null,
			exportedAt: null,
			issues: [
				{
					code: 'INVALID_VERSION',
					message: 'Snapshot must be a JSON object.',
					collectionName: null,
					recordIndex: null,
				},
			],
		};
	}

	const version = typeof value.version === 'number' ? value.version : null;
	const exportedAt = typeof value.exportedAt === 'string' ? value.exportedAt : null;
	if (value.version !== 1) {
		issues.push({
			code: 'INVALID_VERSION',
			message: 'Only local state snapshot version 1 is supported.',
			collectionName: null,
			recordIndex: null,
		});
	}

	if (!Array.isArray(value.collections)) {
		issues.push({
			code: 'INVALID_COLLECTION',
			message: 'Snapshot collections must be an array.',
			collectionName: null,
			recordIndex: null,
		});
		return { valid: false, version, exportedAt, issues };
	}

	const names = new Set<string>();
	const collections = value.collections.flatMap(
		(collectionValue): ParsedJsonStoreSnapshot['collections'][number][] => {
			if (
				!isRecord(collectionValue) ||
				typeof collectionValue.name !== 'string' ||
				!Array.isArray(collectionValue.records)
			) {
				issues.push({
					code: 'INVALID_COLLECTION',
					message: 'Snapshot collection must have name and records.',
					collectionName: null,
					recordIndex: null,
				});
				return [];
			}

			const name = collectionValue.name.trim();
			if (!knownCollectionNameSet.has(name)) {
				issues.push({
					code: 'INVALID_COLLECTION',
					message: `Unknown local state collection: ${name}.`,
					collectionName: name,
					recordIndex: null,
				});
				return [];
			}

			if (names.has(name)) {
				issues.push({
					code: 'DUPLICATE_COLLECTION',
					message: `Duplicate local state collection: ${name}.`,
					collectionName: name,
					recordIndex: null,
				});
				return [];
			}
			names.add(name);

			const records = collectionValue.records.filter((record, index) => {
				if (isRecord(record)) return true;
				issues.push({
					code: 'INVALID_RECORD',
					message: 'Snapshot records must be JSON objects.',
					collectionName: name,
					recordIndex: index,
				});
				return false;
			});

			return [{ name, records }];
		},
	);

	if (issues.length > 0 || version !== 1 || exportedAt === null) {
		return { valid: false, version, exportedAt, issues };
	}

	return {
		valid: true,
		version: 1,
		exportedAt,
		snapshot: { version: 1, exportedAt, collections },
	};
}

function mergeRecords(
	existingRecords: readonly UnknownRecord[],
	incomingRecords: readonly UnknownRecord[],
	collectionName: string,
): readonly UnknownRecord[] {
	const byKey = new Map<string, UnknownRecord>();
	for (const record of existingRecords) byKey.set(recordIdentity(collectionName, record), record);
	for (const record of incomingRecords) byKey.set(recordIdentity(collectionName, record), record);
	return Array.from(byKey.values());
}

function recordIdentity(collectionName: string, record: UnknownRecord): string {
	const id = typeof record.id === 'string' ? record.id : null;
	if (id !== null) return id;

	if (collectionName === 'project-memberships') {
		return `${readString(record, 'projectId')}:${readString(record, 'userId')}`;
	}

	if (collectionName === 'api-documents') {
		return readString(record, 'projectId');
	}

	if (collectionName === 'api-document-revisions') {
		return `${readString(record, 'projectId')}:${String(record.revision ?? '')}`;
	}

	return JSON.stringify(record);
}

function readString(record: UnknownRecord, key: string): string {
	const value = record[key];
	return typeof value === 'string' ? value : '';
}

function parseJsonValue(
	content: string,
): { readonly valid: true; readonly value: unknown } | { readonly valid: false } {
	try {
		return { valid: true, value: JSON.parse(content) as unknown };
	} catch {
		return { valid: false };
	}
}

function detectDuplicateRecordIdentities(
	collectionName: string,
	records: readonly UnknownRecord[],
): readonly JsonStoreIntegrityIssue[] {
	const seen = new Set<string>();
	const issues: JsonStoreIntegrityIssue[] = [];

	for (const [index, record] of records.entries()) {
		const identity = recordIdentity(collectionName, record);
		if (seen.has(identity)) {
			issues.push({
				code: 'DUPLICATE_RECORD_IDENTITY',
				message: `Collection has duplicate record identity: ${identity}.`,
				collectionName,
				recordIndex: index,
				fileName: `${collectionName}.json`,
			});
			continue;
		}
		seen.add(identity);
	}

	return issues;
}

function hasBlockingIntegrityIssue(collection: JsonStoreCollectionIntegrity): boolean {
	return collection.issues.some((issue) =>
		['INVALID_JSON', 'INVALID_COLLECTION_FILE'].includes(issue.code),
	);
}

function normalizeSelectedCollectionNames(
	collections: readonly string[] | undefined,
): readonly string[] | null {
	if (collections === undefined) return null;
	const names = collections
		.map((collection) => collection.trim())
		.filter((collection) => collection.length > 0)
		.filter((collection) => knownCollectionNameSet.has(collection));
	return Array.from(new Set(names)).sort((left, right) => left.localeCompare(right));
}
