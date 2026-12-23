import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { SqlApiDocumentRepository } from '@/modules/api-documents/infrastructure/repositories/sql-api-document.repository';
import { Project } from '@/modules/projects/domain/project.entity';
import { SqlProjectRepository } from '@/modules/projects/infrastructure/repositories/sql-project.repository';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createMigratedDatabase, databaseEngines } from '../database/engines';
import { createCurrentApiDocumentFixture } from '../fixtures/current-api-document.fixture';

describe.each(databaseEngines)('API document repository on $name', (engine) => {
	let database: SqlDatabase;
	let documents: SqlApiDocumentRepository;
	let projectId: Project['id'];

	function documentFor(revision: number, title = 'Payments'): CurrentApiDocumentState {
		const fixture = createCurrentApiDocumentFixture({ revision, title });
		return {
			...fixture,
			projectId,
			sourceImportJobId: createEntityId(),
			updatedAt: new Date(`2026-06-${String(10 + revision).padStart(2, '0')}T00:00:00.000Z`),
		};
	}

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
		documents = new SqlApiDocumentRepository(database);
		const project = Project.rehydrate({
			id: createEntityId(),
			namespaceId: defaultNamespaceId,
			name: 'Payments',
			description: null,
			validation: { lintPolicy: 'warn' },
			links: [],
			createdAt: new Date('2026-06-01T00:00:00.000Z'),
			updatedAt: new Date('2026-06-01T00:00:00.000Z'),
		});
		await new SqlProjectRepository(database).save(project);
		projectId = project.id;
	});

	afterEach(async () => {
		await database.close();
	});

	it('returns nothing for a project that has no document', async () => {
		expect(await documents.findCurrentByProjectId(projectId)).toBeNull();
	});

	it('round-trips the current document including the full OpenAPI body', async () => {
		const saved = documentFor(1);
		await documents.saveCurrentDocument(saved);

		expect(await documents.findCurrentByProjectId(projectId)).toEqual(saved);
	});

	it('keeps exactly one current document per project and replaces it on save', async () => {
		await documents.saveCurrentDocument(documentFor(1, 'First'));
		await documents.saveCurrentDocument(documentFor(2, 'Second'));

		const current = await documents.findCurrentByProjectId(projectId);
		expect(current?.revision).toBe(2);
		expect(current?.document.title).toBe('Second');
	});

	it('appends a revision for every saved revision number, newest first, without duplicates', async () => {
		await documents.saveCurrentDocument(documentFor(1));
		await documents.saveCurrentDocument(documentFor(2));
		await documents.saveCurrentDocument(documentFor(2));

		const revisions = await documents.listRevisionsByProjectId(projectId);

		expect(revisions.map((revision) => revision.revision)).toEqual([2, 1]);
	});

	it('lists revision summaries without loading the OpenAPI body', async () => {
		await documents.saveCurrentDocument(documentFor(1, 'Ledger'));

		const [summary] = await documents.listRevisionsByProjectId(projectId);

		expect(summary).toMatchObject({
			revision: 1,
			title: 'Ledger',
			openapiVersion: '3.1',
		});
		expect(summary).not.toHaveProperty('document');
	});

	it('finds the full snapshot of an earlier revision', async () => {
		const first = documentFor(1, 'First');
		await documents.saveCurrentDocument(first);
		await documents.saveCurrentDocument(documentFor(2, 'Second'));

		const revision = await documents.findRevisionByProjectId(projectId, 1);

		expect(revision?.document).toEqual(first.document);
		expect(await documents.findRevisionByProjectId(projectId, 9)).toBeNull();
	});

	it('removes the document and its history together with the project', async () => {
		await documents.saveCurrentDocument(documentFor(1));

		await database.run('DELETE FROM projects WHERE id = ?', [projectId]);

		expect(await documents.findCurrentByProjectId(projectId)).toBeNull();
		expect(await documents.listRevisionsByProjectId(projectId)).toEqual([]);
	});
});
