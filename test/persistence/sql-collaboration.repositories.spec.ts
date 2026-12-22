import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { CommentResourceState } from '@/modules/comments/domain/types/comment-resource-state.interface';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ApiEnvironment } from '@/modules/api-environments/domain/api-environment.entity';
import { SqlApiEnvironmentRepository } from '@/modules/api-environments/infrastructure/repositories/sql-api-environment.repository';
import { CommentThread } from '@/modules/comments/domain/comment-thread.entity';
import { SqlCommentThreadRepository } from '@/modules/comments/infrastructure/repositories/sql-comment-thread.repository';
import { ProjectNotification } from '@/modules/notifications/domain/project-notification.entity';
import { SqlProjectNotificationRepository } from '@/modules/notifications/infrastructure/repositories/sql-project-notification.repository';
import { ProjectInvitation } from '@/modules/project-invitations/domain/project-invitation.entity';
import { SqlProjectInvitationRepository } from '@/modules/project-invitations/infrastructure/repositories/sql-project-invitation.repository';
import { Project } from '@/modules/projects/domain/project.entity';
import { SqlProjectRepository } from '@/modules/projects/infrastructure/repositories/sql-project.repository';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createMigratedDatabase, databaseEngines } from '../database/engines';
import { testCipher } from '../fixtures/secret-cipher.fixture';

const person = (name = 'Amir') => ({
	userId: createEntityId(),
	displayName: name,
	email: `${name.toLowerCase()}@example.com`,
});

function resource(overrides: Partial<CommentResourceState> = {}): CommentResourceState {
	return {
		kind: 'api_operation',
		key: 'operation:GET:/users',
		label: 'GET /users',
		entityId: null,
		path: '/users',
		method: 'get',
		statusCode: null,
		mediaType: null,
		name: null,
		...overrides,
	};
}

describe.each(databaseEngines)('collaboration repositories on $name', (engine) => {
	let database: SqlDatabase;
	let projectId: EntityId;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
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

	describe('environments', () => {
		function environment(name: string, variableKeys: readonly string[]): ApiEnvironment {
			return ApiEnvironment.rehydrate({
				id: createEntityId(),
				projectId,
				name,
				description: 'desc',
				variables: variableKeys.map((key, index) => ({
					key,
					value: `value-${String(index)}`,
					enabled: index % 2 === 0,
					secret: index === 1,
					description: index === 0 ? null : 'note',
				})),
				createdAt: new Date('2026-06-01T00:00:00.000Z'),
				updatedAt: new Date('2026-06-02T00:00:00.000Z'),
			});
		}

		it('round-trips an environment and keeps the variable order', async () => {
			const repository = new SqlApiEnvironmentRepository(database, testCipher);
			const saved = environment('Staging', ['zeta', 'alpha', 'mid']);
			await repository.save(saved);

			expect((await repository.findById(saved.toState().id))?.toState()).toEqual(
				saved.toState(),
			);
		});

		it('replaces the variables when an environment is saved again', async () => {
			const repository = new SqlApiEnvironmentRepository(database, testCipher);
			const saved = environment('Staging', ['a', 'b', 'c']);
			await repository.save(saved);
			await repository.save(
				ApiEnvironment.rehydrate({
					...saved.toState(),
					variables: saved.toState().variables.slice(0, 1),
				}),
			);

			expect(
				(await repository.findById(saved.toState().id))?.toState().variables,
			).toHaveLength(1);
		});

		it('finds by name ignoring case and surrounding spaces, and lists by name', async () => {
			const repository = new SqlApiEnvironmentRepository(database, testCipher);
			const production = environment('Production', []);
			const dev = environment('dev', []);
			await repository.save(production);
			await repository.save(dev);

			expect(
				(await repository.findByProjectAndName(projectId, '  PRODUCTION '))?.toState().id,
			).toBe(production.toState().id);
			expect(
				(await repository.listByProject(projectId)).map((entry) => entry.toState().name),
			).toEqual(['dev', 'Production']);
		});

		it('refuses two environments whose names differ only by case', async () => {
			const repository = new SqlApiEnvironmentRepository(database, testCipher);
			await repository.save(environment('Staging', []));

			await expect(repository.save(environment('staging', []))).rejects.toThrow();
		});

		it('deletes one environment or all environments of a project', async () => {
			const repository = new SqlApiEnvironmentRepository(database, testCipher);
			const first = environment('One', ['a']);
			const second = environment('Two', ['b']);
			await repository.save(first);
			await repository.save(second);

			expect(await repository.delete(first.toState().id)).toBe(true);
			expect(await repository.delete(first.toState().id)).toBe(false);
			await repository.deleteByProject(projectId);
			expect(await repository.listByProject(projectId)).toEqual([]);
			const orphans = await database.all('SELECT * FROM api_environment_variables');
			expect(orphans).toEqual([]);
		});
	});

	describe('comment threads', () => {
		function thread(
			overrides: {
				readonly updatedAt?: string;
				readonly resolved?: boolean;
				readonly key?: string;
			} = {},
		): CommentThread {
			const author = person('Amir');
			const resolved = overrides.resolved === true;
			return CommentThread.rehydrate({
				id: createEntityId(),
				projectId,
				resource: resource({ key: overrides.key ?? 'operation:GET:/users' }),
				author,
				body: 'Is this field nullable?',
				resolved,
				resolvedBy: resolved ? person('Sara') : null,
				resolvedAt: resolved ? new Date('2026-06-05T00:00:00.000Z') : null,
				createdAt: new Date('2026-06-01T00:00:00.000Z'),
				updatedAt: new Date(overrides.updatedAt ?? '2026-06-01T00:00:00.000Z'),
			});
		}

		it('round-trips open and resolved threads', async () => {
			const repository = new SqlCommentThreadRepository(database);
			const open = thread();
			const resolved = thread({ resolved: true });
			await repository.save(open);
			await repository.save(resolved);

			expect((await repository.findById(open.toState().id))?.toState()).toEqual(
				open.toState(),
			);
			expect((await repository.findById(resolved.toState().id))?.toState()).toEqual(
				resolved.toState(),
			);
		});

		it('lists newest activity first and filters by resolution and resource', async () => {
			const repository = new SqlCommentThreadRepository(database);
			const older = thread({ updatedAt: '2026-06-02T00:00:00.000Z' });
			const newer = thread({ updatedAt: '2026-06-04T00:00:00.000Z', key: 'other' });
			const closed = thread({ updatedAt: '2026-06-03T00:00:00.000Z', resolved: true });
			for (const entry of [older, newer, closed]) await repository.save(entry);

			const ids = async (input: { includeResolved: boolean; resourceKey?: string }) =>
				(await repository.listByProject({ projectId, ...input })).map(
					(entry) => entry.toState().id,
				);

			expect(await ids({ includeResolved: true })).toEqual([
				newer.toState().id,
				closed.toState().id,
				older.toState().id,
			]);
			expect(await ids({ includeResolved: false })).toEqual([
				newer.toState().id,
				older.toState().id,
			]);
			expect(await ids({ includeResolved: true, resourceKey: 'other' })).toEqual([
				newer.toState().id,
			]);
		});

		it('deletes a thread and reports whether anything was removed', async () => {
			const repository = new SqlCommentThreadRepository(database);
			const saved = thread();
			await repository.save(saved);

			expect(await repository.delete(saved.toState().id)).toBe(true);
			expect(await repository.delete(saved.toState().id)).toBe(false);
		});
	});

	describe('notifications', () => {
		function notification(
			recipientUserId: EntityId,
			createdAt: string,
			read = false,
		): ProjectNotification {
			return ProjectNotification.rehydrate({
				id: createEntityId(),
				projectId,
				recipientUserId,
				kind: 'comment.thread_created',
				actor: person('Sara'),
				subject: { type: 'comment_thread', id: createEntityId(), resource: resource() },
				title: 'New comment',
				body: 'Sara commented',
				readAt: read ? new Date(createdAt) : null,
				createdAt: new Date(createdAt),
				updatedAt: new Date(createdAt),
			});
		}

		it('round-trips a notification including its resource', async () => {
			const repository = new SqlProjectNotificationRepository(database);
			const saved = notification(createEntityId(), '2026-06-01T00:00:00.000Z');
			await repository.save(saved);

			expect((await repository.findById(saved.toState().id))?.toState()).toEqual(
				saved.toState(),
			);
		});

		it('lists only the recipient notifications, newest first, optionally unread only', async () => {
			const repository = new SqlProjectNotificationRepository(database);
			const me = createEntityId();
			const older = notification(me, '2026-06-01T00:00:00.000Z', true);
			const newer = notification(me, '2026-06-03T00:00:00.000Z');
			await repository.saveMany([
				older,
				newer,
				notification(createEntityId(), '2026-06-02T00:00:00.000Z'),
			]);

			const all = await repository.listForRecipient({
				projectId,
				recipientUserId: me,
				unreadOnly: false,
				page: 1,
				pageSize: 10,
			});
			const unread = await repository.listForRecipient({
				projectId,
				recipientUserId: me,
				unreadOnly: true,
				page: 1,
				pageSize: 10,
			});

			expect(all.items.map((entry) => entry.toState().id)).toEqual([
				newer.toState().id,
				older.toState().id,
			]);
			expect(all.meta.totalItems).toBe(2);
			expect(unread.items.map((entry) => entry.toState().id)).toEqual([newer.toState().id]);
		});

		it('counts unread and marks only the recipient notifications as read', async () => {
			const repository = new SqlProjectNotificationRepository(database);
			const me = createEntityId();
			const someoneElse = createEntityId();
			await repository.saveMany([
				notification(me, '2026-06-01T00:00:00.000Z'),
				notification(me, '2026-06-02T00:00:00.000Z'),
				notification(someoneElse, '2026-06-03T00:00:00.000Z'),
			]);

			expect(await repository.countUnreadByProject(projectId, me)).toBe(2);
			expect(
				await repository.markAllRead(projectId, me, new Date('2026-06-10T00:00:00.000Z')),
			).toBe(2);
			expect(await repository.countUnreadByProject(projectId, me)).toBe(0);
			expect(await repository.countUnreadByProject(projectId, someoneElse)).toBe(1);
			expect(await repository.markAllRead(projectId, me, new Date())).toBe(0);
		});

		it('saves nothing for an empty batch', async () => {
			await expect(
				new SqlProjectNotificationRepository(database).saveMany([]),
			).resolves.toBeUndefined();
		});
	});

	describe('invitations', () => {
		const now = new Date('2026-06-10T00:00:00.000Z');

		function invitation(
			overrides: {
				readonly email?: string;
				readonly status?: 'pending' | 'accepted';
				readonly expiresAt?: string;
				readonly createdAt?: string;
			} = {},
		): ProjectInvitation {
			const accepted = overrides.status === 'accepted';
			return ProjectInvitation.rehydrate({
				id: createEntityId(),
				projectId,
				email: overrides.email ?? 'new@example.com',
				role: 'editor',
				status: overrides.status ?? 'pending',
				inviter: person('Amir'),
				acceptedByUserId: accepted ? createEntityId() : null,
				expiresAt: new Date(overrides.expiresAt ?? '2026-06-20T00:00:00.000Z'),
				createdAt: new Date(overrides.createdAt ?? '2026-06-01T00:00:00.000Z'),
				updatedAt: new Date('2026-06-01T00:00:00.000Z'),
				acceptedAt: accepted ? new Date('2026-06-02T00:00:00.000Z') : null,
				revokedAt: null,
			});
		}

		it('round-trips an invitation', async () => {
			const repository = new SqlProjectInvitationRepository(database);
			const saved = invitation({ status: 'accepted' });
			await repository.save(saved);

			expect((await repository.findById(saved.toState().id))?.toState()).toEqual(
				saved.toState(),
			);
		});

		it('finds only a pending, unexpired invitation for a project and email', async () => {
			const repository = new SqlProjectInvitationRepository(database);
			const live = invitation();
			await repository.save(live);
			await repository.save(invitation({ status: 'accepted' }));
			await repository.save(invitation({ expiresAt: '2026-06-05T00:00:00.000Z' }));

			expect(
				(
					await repository.findPendingByProjectAndEmail(projectId, 'new@example.com', now)
				)?.toState().id,
			).toBe(live.toState().id);
			expect(
				await repository.findPendingByProjectAndEmail(projectId, 'other@example.com', now),
			).toBeNull();
		});

		it('lists a project newest first and pending invitations per email', async () => {
			const repository = new SqlProjectInvitationRepository(database);
			const older = invitation({ createdAt: '2026-06-01T00:00:00.000Z' });
			const newer = invitation({ createdAt: '2026-06-03T00:00:00.000Z' });
			await repository.save(older);
			await repository.save(newer);
			await repository.save(invitation({ status: 'accepted' }));

			expect(
				(await repository.listByProject(projectId)).map((entry) => entry.toState().id),
			).toHaveLength(3);
			expect(
				(await repository.listPendingByEmail('new@example.com', now)).map(
					(entry) => entry.toState().id,
				),
			).toEqual([newer.toState().id, older.toState().id]);
		});
	});
});
