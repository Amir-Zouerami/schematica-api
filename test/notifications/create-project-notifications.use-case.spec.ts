import { describe, expect, it } from 'vitest';

import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import type { ProjectNotificationRepository } from '@/modules/notifications/application/types/project-notification-repository.interface';
import type { ProjectNotification } from '@/modules/notifications/domain/project-notification.entity';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { PaginatedResult } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ProjectAudienceService } from '@/modules/access-control/application/project-audience.service';
import { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import { CreateProjectNotificationsUseCase } from '@/modules/notifications/application/use-cases/create-project-notifications.use-case';
import { createEntityId } from '@/shared/domain/entity-id';

import { noGrants } from '../fixtures/project-roles.fixture';

const projectId = createEntityId();
const actorUserId = createEntityId();
const editorUserId = createEntityId();
const viewerUserId = createEntityId();

function createUseCase(
	notifications: ProjectNotificationRepository,
	memberships: readonly ProjectMembership[],
	names: ReadonlyMap<string, string> = new Map(),
): CreateProjectNotificationsUseCase {
	return new CreateProjectNotificationsUseCase(
		new ProjectAudienceService(new StaticMembershipRepository(memberships), noGrants),
		{
			listUsers: async () => [],
			getUser: async () => {
				throw new Error('not used');
			},
			findUser: async (userId) => {
				const displayName = names.get(userId);
				return displayName === undefined
					? null
					: {
							id: userId as EntityId,
							displayName,
							email: 'x@example.com',
							status: 'active',
							systemRole: 'member',
							hasPicture: false,
						};
			},
		},
		notifications,
		new StaticClock(new Date('2026-06-26T10:00:00.000Z')),
	);
}

/** Notification fan-out must never notify the actor or duplicate recipients. */
describe('CreateProjectNotificationsUseCase', () => {
	it('creates unread notifications for other project members only', async () => {
		const notifications = new RecordingNotificationRepository();
		const useCase = createUseCase(notifications, [
			membership(actorUserId, 'owner'),
			membership(editorUserId, 'editor'),
			membership(editorUserId, 'editor'),
			membership(viewerUserId, 'viewer'),
		]);

		await useCase.execute({
			projectId,
			actor: {
				userId: actorUserId,
				displayName: 'Ava Editor',
				email: 'ava@example.com',
				systemRole: 'member',
				source: 'development-header',
			},
			kind: 'comment.thread_created',
			title: 'New comment',
			body: 'Ava commented on GET /users توضیح',
			subject: {
				type: 'comment_thread',
				id: createEntityId(),
				resource: {
					kind: 'api_operation',
					key: 'api_operation:GET:/users',
					label: 'GET /users توضیح',
					entityId: null,
					path: '/users',
					method: 'GET',
					statusCode: null,
					mediaType: null,
					name: null,
				},
			},
		});

		const states = notifications.saved.map((notification) => notification.toState());
		expect(states.map((state) => state.recipientUserId).sort()).toEqual(
			[editorUserId, viewerUserId].sort(),
		);
		expect(states.every((state) => state.readAt === null)).toBe(true);
		expect(states[0]?.subject.resource.label).toBe('GET /users توضیح');
	});

	it('tells a mentioned person they were mentioned, and on edits only newly named people', async () => {
		const notifications = new RecordingNotificationRepository();
		const useCase = createUseCase(
			notifications,
			[membership(editorUserId, 'editor'), membership(viewerUserId, 'viewer')],
			new Map([
				[editorUserId, 'رضا محمدی'],
				[viewerUserId, 'Sara Karimi'],
			]),
		);
		const command = {
			projectId,
			actor: {
				userId: actorUserId,
				displayName: 'Ava',
				email: null,
				systemRole: 'member' as const,
				source: 'development-header' as const,
			},
			kind: 'comment.thread_created' as const,
			title: 'New note',
			body: 'body',
			subject: {
				type: 'comment_thread' as const,
				id: createEntityId(),
				resource: {
					kind: 'api_operation' as const,
					key: 'k',
					label: null,
					entityId: null,
					path: '/users',
					method: 'GET',
					statusCode: null,
					mediaType: null,
					name: null,
				},
			},
		};

		const first = await useCase.execute({ ...command, mentions: { text: 'ببین @رضامحمدی.' } });
		expect(first.map((n) => [n.recipientUserId, n.toState().kind])).toEqual([
			[editorUserId, 'comment.mention'],
			[viewerUserId, 'comment.thread_created'],
		]);

		const edited = await useCase.execute({
			...command,
			mentions: { text: '@رضامحمدی and @SaraKarimi', previousText: '@رضامحمدی' },
			mentionsOnly: true,
		});
		expect(edited.map((n) => n.recipientUserId)).toEqual([viewerUserId]);
	});
});

class StaticClock implements Clock {
	constructor(private readonly currentDate: Date) {}

	now(): Date {
		return this.currentDate;
	}
}

class StaticMembershipRepository implements ProjectMembershipRepository {
	constructor(private readonly memberships: readonly ProjectMembership[]) {}

	async save(): Promise<void> {}

	async findByProjectAndUser(
		selectedProjectId: EntityId,
		userId: EntityId,
	): Promise<ProjectMembership | null> {
		return (
			this.memberships.find(
				(candidate) =>
					candidate.projectId === selectedProjectId && candidate.userId === userId,
			) ?? null
		);
	}

	async listByProjectId(selectedProjectId: EntityId): Promise<readonly ProjectMembership[]> {
		return this.memberships.filter((membership) => membership.projectId === selectedProjectId);
	}

	async listProjectIdsByUser(userId: EntityId): Promise<readonly EntityId[]> {
		return this.memberships
			.filter((membership) => membership.userId === userId)
			.map((membership) => membership.projectId);
	}

	async deleteByProjectAndUser(): Promise<void> {}

	async deleteByProjectId(): Promise<void> {}
}

class RecordingNotificationRepository implements ProjectNotificationRepository {
	readonly saved: ProjectNotification[] = [];

	async save(notification: ProjectNotification): Promise<void> {
		this.saved.push(notification);
	}

	async saveMany(notifications: readonly ProjectNotification[]): Promise<void> {
		this.saved.push(...notifications);
	}

	async findById(): Promise<ProjectNotification | null> {
		return null;
	}

	async listForRecipient(): Promise<PaginatedResult<ProjectNotification>> {
		return {
			items: [],
			meta: { page: 1, pageSize: 20, totalItems: 0, totalPages: 1 },
		};
	}

	async countUnreadByProject(): Promise<number> {
		return 0;
	}

	async markAllRead(): Promise<number> {
		return 0;
	}

	async listInbox(): Promise<PaginatedResult<ProjectNotification>> {
		return { items: [], meta: { page: 1, pageSize: 20, totalItems: 0, totalPages: 1 } };
	}

	async countUnreadInbox(): Promise<number> {
		return 0;
	}

	async markInboxRead(): Promise<number> {
		return 0;
	}

	async deleteByProject(): Promise<void> {}
}

function membership(userId: EntityId, role: 'owner' | 'editor' | 'viewer'): ProjectMembership {
	return ProjectMembership.create({
		projectId,
		userId,
		role,
		createdAt: new Date('2026-06-26T09:00:00.000Z'),
	});
}
