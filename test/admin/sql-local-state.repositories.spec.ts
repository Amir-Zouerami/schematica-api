import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import { SqlProjectMembershipRepository } from '@/modules/access-control/infrastructure/repositories/sql-project-membership.repository';
import { SqlLocalStateMaintenanceRepository } from '@/modules/admin/infrastructure/repositories/sql-local-state-maintenance.repository';
import { SqlLocalStateSnapshotRepository } from '@/modules/admin/infrastructure/repositories/sql-local-state-snapshot.repository';
import { Project } from '@/modules/projects/domain/project.entity';
import { SqlProjectRepository } from '@/modules/projects/infrastructure/repositories/sql-project.repository';
import { latestSchemaVersion, schemaMigrations } from '@/platform/database/migrations';
import { RowReader } from '@/platform/database/sql/row-reader';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import {
	createMigratedDatabase,
	databaseEngines,
	postgresEngine,
	sqliteEngine,
} from '../database/engines';
import { deferred } from '../fixtures/deferred';

async function seedProject(database: SqlDatabase, name: string): Promise<EntityId> {
	const project = Project.rehydrate({
		id: createEntityId(),
		namespaceId: defaultNamespaceId,
		name,
		description: null,
		validation: { lintPolicy: 'warn' },
		links: [],
		createdAt: new Date('2026-06-01T00:00:00.000Z'),
		updatedAt: new Date('2026-06-01T00:00:00.000Z'),
	});
	await new SqlProjectRepository(database).save(project);
	await new SqlProjectMembershipRepository(database).save(
		ProjectMembership.rehydrate({
			projectId: project.id,
			userId: createEntityId(),
			role: 'owner',
			createdAt: new Date('2026-06-01T00:00:00.000Z'),
			updatedAt: new Date('2026-06-01T00:00:00.000Z'),
		}),
	);
	return project.id;
}

async function insertAuditEvent(database: SqlDatabase, metadata: string): Promise<EntityId> {
	const id = createEntityId();
	await database.run(
		`INSERT INTO audit_events (id, project_id, action, actor_type, subject_type, summary, metadata, occurred_at)
		 VALUES (?, ?, 'project.import_applied', 'system', 'project', 'summary', ?, '2026-06-01T00:00:00.000Z')`,
		[id, createEntityId(), metadata],
	);
	return id;
}

async function countRows(database: SqlDatabase, table: string): Promise<number> {
	const rows = await database.all(`SELECT COUNT(*) AS total FROM ${table}`);
	return new RowReader(rows[0] ?? {}).integer('total');
}

describe.each(databaseEngines)('snapshot of a database in use on $name', (engine) => {
	let database: SqlDatabase;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
		await seedProject(database, 'Payments');
	});

	afterEach(async () => {
		await database.close();
	});

	it('never holds a member of a project it does not hold', async () => {
		const projectsRead = deferred();
		const written = deferred();
		/** The same database, pausing once the projects have been read. */
		const watched: SqlDatabase = {
			dialect: database.dialect,
			location: database.location,
			run: (sql, params) => database.run(sql, params),
			exec: (script) => database.exec(script),
			transaction: (work) => database.transaction(work),
			close: () => database.close(),
			all: async (sql, params) => {
				const rows = await database.all(sql, params);
				if (/FROM projects ORDER BY/u.test(sql)) {
					projectsRead.resolve();
					// Long enough for a write that is allowed to run to finish.
					await Promise.race([
						written.promise,
						new Promise((resolve) => setTimeout(resolve, 100)),
					]);
				}
				return rows;
			},
		};

		const exporting = new SqlLocalStateSnapshotRepository(watched).exportSnapshot();
		await projectsRead.promise;
		const writing = seedProject(database, 'Late').then(() => written.resolve());
		const snapshot = await exporting;
		await writing;

		const records = (name: string) =>
			snapshot.collections.find((collection) => collection.name === name)?.records ?? [];
		const projects = new Set(records('projects').map((project) => project['id']));
		expect(
			records('project_memberships').filter((m) => !projects.has(m['project_id'])),
		).toEqual([]);
	});
});

describe.each(databaseEngines)('local state maintenance on $name', (engine) => {
	let database: SqlDatabase;
	let maintenance: SqlLocalStateMaintenanceRepository;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
		maintenance = new SqlLocalStateMaintenanceRepository(database);
	});

	afterEach(async () => {
		await database.close();
	});

	it('reports a healthy database with accurate counts and schema information', async () => {
		await seedProject(database, 'Payments');

		const report = await maintenance.checkIntegrity();

		expect(report).toMatchObject({
			provider: engine.name === 'SQLite' ? 'sqlite' : 'postgresql',
			valid: true,
			issueCount: 0,
			schemaVersion: latestSchemaVersion,
			schemaMigrationCount: schemaMigrations.length,
		});
		expect(report.collections.find((entry) => entry.name === 'projects')).toMatchObject({
			itemCount: 1,
			valid: true,
			malformedRecordCount: 0,
		});
		// The project, its membership and the default namespace every database starts with.
		expect(report.recordCount).toBe(3);
	});

	it('flags a row whose JSON column cannot be parsed', async () => {
		const brokenId = await insertAuditEvent(database, '{not json');
		await insertAuditEvent(database, '{"fine":true}');

		const report = await maintenance.checkIntegrity();

		expect(report.valid).toBe(false);
		expect(report.issues).toEqual([
			expect.objectContaining({
				code: 'INVALID_JSON',
				collectionName: 'audit_events',
				recordKey: brokenId,
			}),
		]);
		expect(report.collections.find((entry) => entry.name === 'audit_events')).toMatchObject({
			itemCount: 2,
			malformedRecordCount: 1,
			valid: false,
		});
	});

	it('previews compaction without changing anything on a dry run', async () => {
		await insertAuditEvent(database, '{broken');

		const result = await maintenance.compact({ dryRun: true, collections: ['audit_events'] });

		expect(result.dryRun).toBe(true);
		expect(result.collections[0]).toMatchObject({
			compacted: false,
			removedMalformedRecordCount: 1,
			beforeCount: 1,
			afterCount: 0,
		});
		expect(await countRows(database, 'audit_events')).toBe(1);
	});

	it('removes only malformed rows when compacting and reports a clean database afterwards', async () => {
		await insertAuditEvent(database, '{broken');
		await insertAuditEvent(database, '{"ok":1}');

		const result = await maintenance.compact({ dryRun: false });

		expect(result.removedMalformedRecordCount).toBe(1);
		expect(result.compactedCollectionCount).toBe(1);
		expect(result.integrity.valid).toBe(true);
		expect(await countRows(database, 'audit_events')).toBe(1);
	});

	it('skips unknown collections and collections with nothing to compact', async () => {
		const result = await maintenance.compact({
			dryRun: false,
			collections: ['nope', 'projects'],
		});

		expect(result.collections.map((entry) => entry.skippedReason)).toEqual([
			'Unknown collection.',
			'Nothing to compact.',
		]);
		expect(result.skippedCollectionCount).toBe(2);
	});
});

describe.each(databaseEngines)('local state snapshots on $name', (engine) => {
	let database: SqlDatabase;
	let snapshots: SqlLocalStateSnapshotRepository;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
		snapshots = new SqlLocalStateSnapshotRepository(database);
	});

	afterEach(async () => {
		await database.close();
	});

	it('exports every registered table in dependency order', async () => {
		await seedProject(database, 'Payments');

		const snapshot = await snapshots.exportSnapshot();
		const names = snapshot.collections.map((entry) => entry.name);

		expect(snapshot.version).toBe(1);
		expect(names.indexOf('projects')).toBeLessThan(names.indexOf('project_memberships'));
		expect(
			snapshot.collections.find((entry) => entry.name === 'projects')?.records,
		).toHaveLength(1);
	});

	it('restores an exported snapshot into an empty database', async () => {
		const projectId = await seedProject(database, 'Payments');
		const snapshot = await snapshots.exportSnapshot();
		const target = await createMigratedDatabase(engine);
		try {
			const result = await new SqlLocalStateSnapshotRepository(target).restoreSnapshot({
				snapshot,
				mode: 'replace',
				dryRun: false,
			});

			expect(result.valid).toBe(true);
			expect(result.collections.find((entry) => entry.name === 'projects')).toMatchObject({
				incomingCount: 1,
				insertedCount: 1,
				replacedCount: 0,
			});
			expect(
				await new SqlProjectRepository(target)
					.findById(projectId)
					.then((entry) => entry?.toState().name),
			).toBe('Payments');
		} finally {
			await target.close();
		}
	});

	it('writes nothing on a dry run', async () => {
		await seedProject(database, 'Payments');
		const snapshot = await snapshots.exportSnapshot();
		const target = await createMigratedDatabase(engine);
		try {
			await new SqlLocalStateSnapshotRepository(target).restoreSnapshot({
				snapshot,
				mode: 'replace',
				dryRun: true,
			});

			expect(await countRows(target, 'projects')).toBe(0);
		} finally {
			await target.close();
		}
	});

	it('merges by primary key: keeps other rows and replaces matching ones', async () => {
		const sharedId = await seedProject(database, 'Original');
		const snapshot = await snapshots.exportSnapshot();
		await database.run('UPDATE projects SET name = ? WHERE id = ?', ['Changed', sharedId]);
		await seedProject(database, 'Only here');

		const result = await snapshots.restoreSnapshot({ snapshot, mode: 'merge', dryRun: false });

		expect(result.collections.find((entry) => entry.name === 'projects')).toMatchObject({
			insertedCount: 0,
			replacedCount: 1,
		});
		expect(await countRows(database, 'projects')).toBe(2);
		expect((await new SqlProjectRepository(database).findById(sharedId))?.toState().name).toBe(
			'Original',
		);
	});

	it('replace mode removes rows that are not in the snapshot', async () => {
		await seedProject(database, 'Kept');
		const snapshot = await snapshots.exportSnapshot();
		await seedProject(database, 'Extra');

		await snapshots.restoreSnapshot({ snapshot, mode: 'replace', dryRun: false });

		expect(await countRows(database, 'projects')).toBe(1);
	});

	it('restores a snapshot made before namespaces into the default namespace', async () => {
		const project = (id: string, name: string, createdAt: string) => ({
			id,
			name,
			description: null,
			lint_policy: 'warn',
			created_at: createdAt,
			updated_at: createdAt,
		});
		const snapshot = {
			version: 1,
			exportedAt: '2026-06-01T00:00:00.000Z',
			collections: [
				{
					name: 'projects',
					records: [
						project(createEntityId(), 'payments', '2026-01-02T00:00:00.000Z'),
						project(createEntityId(), 'Payments', '2026-01-01T00:00:00.000Z'),
					],
				},
			],
		};

		const result = await snapshots.restoreSnapshot({
			snapshot,
			mode: 'replace',
			dryRun: false,
		});

		expect(result.valid).toBe(true);
		const rows = await database.all(
			'SELECT name, namespace_id FROM projects ORDER BY created_at',
		);
		expect(rows.map((row) => [row['name'], row['namespace_id']])).toEqual([
			['Payments', defaultNamespaceId],
			['payments (2)', defaultNamespaceId],
		]);
	});

	it('restores the import jobs of a snapshot made before imports carried environments', async () => {
		const project = await seedProject(database, 'Imports');
		const snapshot = {
			version: 1,
			exportedAt: '2026-06-01T00:00:00.000Z',
			collections: [
				{
					name: 'import_jobs',
					records: [
						{
							id: createEntityId(),
							project_id: project,
							source_format: 'openapi-json',
							status: 'previewed',
							title: 'Old',
							version: '1',
							openapi_version: '3.1',
							path_count: 0,
							operation_count: 0,
							schema_count: 0,
							document: '{}',
							warnings: '[]',
							created_at: '2026-01-01T00:00:00.000Z',
							applied_at: null,
						},
					],
				},
			],
		};

		const result = await snapshots.restoreSnapshot({ snapshot, mode: 'merge', dryRun: false });

		expect(result.valid).toBe(true);
		expect(await database.all('SELECT environments FROM import_jobs')).toEqual([
			{ environments: '[]' },
		]);
	});

	it('refuses a project that names a key but no namespace', async () => {
		const snapshot = {
			version: 1,
			exportedAt: '2026-06-01T00:00:00.000Z',
			collections: [
				{
					name: 'projects',
					records: [
						{
							id: createEntityId(),
							name: 'Payments',
							description: null,
							lint_policy: 'warn',
							created_at: 'x',
							updated_at: 'x',
							name_key: 'payments',
						},
					],
				},
			],
		};

		const result = await snapshots.restoreSnapshot({ snapshot, mode: 'replace', dryRun: true });

		expect(result.valid).toBe(false);
		expect(result.issues[0]?.message).toContain('namespace_id');
	});

	it('rolls back the whole restore when a row cannot be applied', async () => {
		await seedProject(database, 'Existing');
		const snapshot = {
			version: 1,
			exportedAt: '2026-06-01T00:00:00.000Z',
			collections: [
				{
					name: 'project_memberships',
					records: [
						{
							project_id: createEntityId(),
							user_id: createEntityId(),
							role: 'owner',
							created_at: 'x',
							updated_at: 'x',
						},
					],
				},
			],
		};

		await expect(
			snapshots.restoreSnapshot({ snapshot, mode: 'replace', dryRun: false }),
		).rejects.toThrow();

		expect(await countRows(database, 'projects')).toBe(1);
		expect(await countRows(database, 'project_memberships')).toBe(1);
	});

	it.each([
		['not an object', 'text', 'INVALID_VERSION'],
		['a wrong version', { version: 2, collections: [] }, 'INVALID_VERSION'],
		['no collections array', { version: 1 }, 'INVALID_COLLECTION'],
		[
			'an unknown collection',
			{ version: 1, collections: [{ name: 'nope', records: [] }] },
			'INVALID_COLLECTION',
		],
		[
			'a duplicated collection',
			{
				version: 1,
				collections: [
					{ name: 'projects', records: [] },
					{ name: 'projects', records: [] },
				],
			},
			'DUPLICATE_COLLECTION',
		],
		[
			'an unknown column',
			{ version: 1, collections: [{ name: 'projects', records: [{ nope: 1 }] }] },
			'INVALID_RECORD',
		],
		[
			'a missing required column',
			{
				version: 1,
				collections: [{ name: 'projects', records: [{ id: createEntityId() }] }],
			},
			'INVALID_RECORD',
		],
	])('rejects a snapshot with %s', async (_label, snapshot, code) => {
		const result = await snapshots.validateSnapshot(snapshot);

		expect(result.valid).toBe(false);
		expect(result.issues.map((issue) => issue.code)).toContain(code);
	});

	it('rejects duplicate primary keys inside a collection and invalid JSON in a JSON column', async () => {
		const row = {
			id: createEntityId(),
			project_id: createEntityId(),
			action: 'project.import_applied',
			actor_type: 'system',
			actor_id: null,
			actor_display_name: null,
			subject_type: 'project',
			subject_id: null,
			summary: 's',
			metadata: '{}',
			occurred_at: 'x',
		};
		const duplicate = await snapshots.validateSnapshot({
			version: 1,
			collections: [{ name: 'audit_events', records: [row, row] }],
		});
		const badJson = await snapshots.validateSnapshot({
			version: 1,
			collections: [{ name: 'audit_events', records: [{ ...row, metadata: '{oops' }] }],
		});

		expect(duplicate.issues[0]?.message).toMatch(/Duplicate primary key/);
		expect(badJson.issues[0]?.message).toMatch(/valid JSON/);
	});
});

describe.skipIf(postgresEngine === null)('local state snapshots across engines', () => {
	it('restores a SQLite backup into PostgreSQL and the other way round', async () => {
		if (postgresEngine === null) return;
		const sqlite = await createMigratedDatabase(sqliteEngine);
		const postgres = await createMigratedDatabase(postgresEngine);
		try {
			const projectId = await seedProject(sqlite, 'Portable');
			await new SqlLocalStateSnapshotRepository(postgres).restoreSnapshot({
				snapshot: await new SqlLocalStateSnapshotRepository(sqlite).exportSnapshot(),
				mode: 'replace',
				dryRun: false,
			});
			expect(
				(await new SqlProjectRepository(postgres).findById(projectId))?.toState().name,
			).toBe('Portable');

			const returned = await createMigratedDatabase(sqliteEngine);
			try {
				await new SqlLocalStateSnapshotRepository(returned).restoreSnapshot({
					snapshot: await new SqlLocalStateSnapshotRepository(postgres).exportSnapshot(),
					mode: 'replace',
					dryRun: false,
				});
				expect(await countRows(returned, 'project_memberships')).toBe(1);
			} finally {
				await returned.close();
			}
		} finally {
			await sqlite.close();
			await postgres.close();
		}
	});
});
