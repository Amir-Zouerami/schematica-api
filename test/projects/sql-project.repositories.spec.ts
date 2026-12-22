import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import { SqlProjectMembershipRepository } from '@/modules/access-control/infrastructure/repositories/sql-project-membership.repository';
import { Project } from '@/modules/projects/domain/project.entity';
import { SqlProjectRepository } from '@/modules/projects/infrastructure/repositories/sql-project.repository';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createMigratedDatabase, databaseEngines } from '../database/engines';

function project(createdAt: string, overrides: { readonly name?: string } = {}): Project {
	return Project.rehydrate({
		id: createEntityId(),
		namespaceId: defaultNamespaceId,
		name: overrides.name ?? `Payments API ${createdAt}`,
		description: null,
		validation: { lintPolicy: 'warn' },
		links: [],
		createdAt: new Date(createdAt),
		updatedAt: new Date(createdAt),
	});
}

function membership(
	projectId: Project['id'],
	userId = createEntityId(),
	role: 'owner' | 'editor' | 'viewer' = 'editor',
	createdAt = '2026-06-01T00:00:00.000Z',
): ProjectMembership {
	return ProjectMembership.rehydrate({
		projectId,
		userId,
		role,
		createdAt: new Date(createdAt),
		updatedAt: new Date(createdAt),
	});
}

describe.each(databaseEngines)('project repositories on $name', (engine) => {
	let database: SqlDatabase;
	let projects: SqlProjectRepository;
	let memberships: SqlProjectMembershipRepository;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
		projects = new SqlProjectRepository(database);
		memberships = new SqlProjectMembershipRepository(database);
	});

	afterEach(async () => {
		await database.close();
	});

	describe('projects', () => {
		it('round-trips a project including its validation settings', async () => {
			const saved = Project.rehydrate({
				id: createEntityId(),
				namespaceId: defaultNamespaceId,
				name: 'Ledger',
				description: 'Core ledger',
				validation: { lintPolicy: 'strict' },
				links: [],
				createdAt: new Date('2026-06-01T10:00:00.000Z'),
				updatedAt: new Date('2026-06-02T10:00:00.000Z'),
			});
			await projects.save(saved);

			expect((await projects.findById(saved.id))?.toState()).toEqual(saved.toState());
		});

		it('tells the person which name is taken when two projects share one in a namespace', async () => {
			await projects.save(project('2026-06-01T00:00:00.000Z', { name: 'Billing' }));

			await expect(
				projects.save(project('2026-06-02T00:00:00.000Z', { name: 'billing' })),
			).rejects.toThrow('A project named "billing" already exists in this namespace');
		});

		it('updates in place and reports whether a delete removed anything', async () => {
			const saved = project('2026-06-01T00:00:00.000Z');
			await projects.save(saved);
			await projects.save(
				Project.rehydrate({ ...saved.toState(), name: 'Renamed', updatedAt: new Date() }),
			);

			expect((await projects.findById(saved.id))?.toState().name).toBe('Renamed');
			expect(await projects.delete(saved.id)).toBe(true);
			expect(await projects.delete(saved.id)).toBe(false);
			expect(await projects.findById(saved.id)).toBeNull();
		});

		it('pages newest first with accurate totals', async () => {
			const oldest = project('2026-06-01T00:00:00.000Z');
			const middle = project('2026-06-02T00:00:00.000Z');
			const newest = project('2026-06-03T00:00:00.000Z');
			for (const entry of [middle, oldest, newest]) await projects.save(entry);

			const firstPage = await projects.list({ page: 1, pageSize: 2 });
			const secondPage = await projects.list({ page: 2, pageSize: 2 });

			expect(firstPage.items.map((entry) => entry.id)).toEqual([newest.id, middle.id]);
			expect(secondPage.items.map((entry) => entry.id)).toEqual([oldest.id]);
			expect(firstPage.meta).toEqual({ page: 1, pageSize: 2, totalItems: 3, totalPages: 2 });
		});

		it('limits a listing to the given project ids', async () => {
			const first = project('2026-06-01T00:00:00.000Z');
			const second = project('2026-06-02T00:00:00.000Z');
			await projects.save(first);
			await projects.save(second);

			const page = await projects.listByIds([first.id], { page: 1, pageSize: 10 });
			const none = await projects.listByIds([], { page: 1, pageSize: 10 });

			expect(page.items.map((entry) => entry.id)).toEqual([first.id]);
			expect(page.meta.totalItems).toBe(1);
			expect(none).toEqual({
				items: [],
				meta: { page: 1, pageSize: 10, totalItems: 0, totalPages: 1 },
			});
		});
	});

	describe('memberships', () => {
		it('stores one membership per project and user and updates the role in place', async () => {
			const owner = project('2026-06-01T00:00:00.000Z');
			await projects.save(owner);
			const userId = createEntityId();
			await memberships.save(membership(owner.id, userId, 'viewer'));
			await memberships.save(membership(owner.id, userId, 'owner'));

			const found = await memberships.findByProjectAndUser(owner.id, userId);
			expect(found?.toState().role).toBe('owner');
			expect(await memberships.listByProjectId(owner.id)).toHaveLength(1);
		});

		it('lists a project oldest first and finds the projects a user belongs to', async () => {
			const first = project('2026-06-01T00:00:00.000Z');
			const second = project('2026-06-02T00:00:00.000Z');
			await projects.save(first);
			await projects.save(second);
			const userId = createEntityId();
			const later = membership(
				first.id,
				createEntityId(),
				'viewer',
				'2026-06-09T00:00:00.000Z',
			);
			const earlier = membership(first.id, userId, 'owner', '2026-06-03T00:00:00.000Z');
			await memberships.save(later);
			await memberships.save(earlier);
			await memberships.save(membership(second.id, userId));

			expect(
				(await memberships.listByProjectId(first.id)).map(
					(entry) => entry.toState().userId,
				),
			).toEqual([userId, later.toState().userId]);
			expect([...(await memberships.listProjectIdsByUser(userId))].sort()).toEqual(
				[first.id, second.id].sort(),
			);
		});

		it('deletes one membership or every membership of a project', async () => {
			const entry = project('2026-06-01T00:00:00.000Z');
			await projects.save(entry);
			const keep = createEntityId();
			const remove = createEntityId();
			await memberships.save(membership(entry.id, keep));
			await memberships.save(membership(entry.id, remove));

			await memberships.deleteByProjectAndUser(entry.id, remove);
			expect(await memberships.listByProjectId(entry.id)).toHaveLength(1);

			await memberships.deleteByProjectId(entry.id);
			expect(await memberships.listByProjectId(entry.id)).toHaveLength(0);
		});

		it('disappears together with its project', async () => {
			const entry = project('2026-06-01T00:00:00.000Z');
			await projects.save(entry);
			await memberships.save(membership(entry.id));

			await projects.delete(entry.id);

			expect(await memberships.listByProjectId(entry.id)).toEqual([]);
		});
	});
});
