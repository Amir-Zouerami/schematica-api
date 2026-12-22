import { describe, expect, it } from 'vitest';

import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import type { AuditEventRepository } from '@/modules/audit-log/application/types/audit-event-repository.interface';
import type { CommentThreadRepository } from '@/modules/comments/application/types/comment-thread-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { PaginatedResult, PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import { ListProjectActivityUseCase } from '@/modules/activity/application/use-cases/list-project-activity.use-case';
import { AuditEvent } from '@/modules/audit-log/domain/audit-event.entity';
import { CommentThread } from '@/modules/comments/domain/comment-thread.entity';
import { Project } from '@/modules/projects/domain/project.entity';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { rolesFromMemberships } from '../fixtures/project-roles.fixture';

const projectId = createEntityId();
const actorUserId = createEntityId();
const commentThreadId = createEntityId();

/** Project activity must enrich audit history without making audit storage mutable or comment-owned. */
describe('ListProjectActivityUseCase', () => {
	it('lists audit-backed activity with Persian comment context', async () => {
		const comment = CommentThread.rehydrate({
			id: commentThreadId,
			projectId,
			resource: {
				kind: 'api_operation',
				key: 'api_operation:GET:/users',
				label: 'GET /users دریافت کاربران',
				entityId: null,
				path: '/users',
				method: 'GET',
				statusCode: null,
				mediaType: null,
				name: null,
			},
			author: {
				userId: actorUserId,
				displayName: 'Amir',
				email: 'amir@example.com',
			},
			body: 'این پاسخ باید مثال خطای جداگانه داشته باشد.',
			resolved: false,
			resolvedBy: null,
			resolvedAt: null,
			createdAt: new Date('2026-06-26T12:00:00.000Z'),
			updatedAt: new Date('2026-06-26T12:00:00.000Z'),
		});
		const useCase = new ListProjectActivityUseCase(
			new StaticProjectRepository(),
			new StaticAuditRepository([
				AuditEvent.create({
					id: createEntityId(),
					projectId,
					action: 'comment.created',
					actor: {
						type: 'user',
						id: actorUserId,
						displayName: 'Amir',
					},
					subject: { type: 'comment_thread', id: commentThreadId },
					summary: 'Comment created',
					metadata: { resourceKey: 'api_operation:GET:/users' },
					occurredAt: new Date('2026-06-26T12:01:00.000Z'),
				}),
			]),
			new StaticCommentRepository([comment]),
			new AuthorizeProjectActionUseCase(
				rolesFromMemberships(
					new StaticMembershipRepository([membership(actorUserId, 'viewer')]),
				),
			),
		);

		const result = await useCase.execute({
			projectId,
			actor: {
				userId: actorUserId,
				displayName: 'Amir',
				email: 'amir@example.com',
				systemRole: 'member',
				source: 'development-header',
			},
			page: 1,
			pageSize: 10,
		});

		expect(result.items).toHaveLength(1);
		expect(result.items[0]?.commentContext?.bodyExcerpt).toBe(
			'این پاسخ باید مثال خطای جداگانه داشته باشد.',
		);
		expect(result.items[0]?.commentContext?.resource.label).toBe('GET /users دریافت کاربران');
	});
});

class StaticProjectRepository implements ProjectRepository {
	async save(): Promise<void> {}

	async findByName(): Promise<Project | null> {
		return null;
	}

	async operationCounts(): Promise<ReadonlyMap<EntityId, number>> {
		return new Map();
	}

	async findById(selectedProjectId: EntityId): Promise<Project | null> {
		if (selectedProjectId !== projectId) return null;
		return Project.create({
			id: projectId,
			namespaceId: defaultNamespaceId,
			name: 'Payments',
			createdAt: new Date('2026-06-26T10:00:00.000Z'),
		});
	}

	async list(input: PaginationInput): Promise<PaginatedResult<Project>> {
		return { items: [], meta: emptyMeta(input) };
	}

	async listByIds(
		ids: readonly EntityId[],
		input: PaginationInput,
	): Promise<PaginatedResult<Project>> {
		return { items: [], meta: emptyMeta(input) };
	}

	async delete(): Promise<boolean> {
		return false;
	}
}

class StaticAuditRepository implements AuditEventRepository {
	constructor(private readonly events: readonly AuditEvent[]) {}

	async append(): Promise<void> {}

	async listAll(): Promise<PaginatedResult<AuditEvent>> {
		return {
			items: [...this.events],
			meta: { page: 1, pageSize: 50, totalItems: this.events.length, totalPages: 1 },
		};
	}

	async listByProjectId(
		selectedProjectId: EntityId,
		input: PaginationInput,
	): Promise<PaginatedResult<AuditEvent>> {
		const matching = this.events.filter((event) => event.projectId === selectedProjectId);
		return {
			items: matching,
			meta: {
				page: input.page,
				pageSize: input.pageSize,
				totalItems: matching.length,
				totalPages: 1,
			},
		};
	}
}

class StaticCommentRepository implements CommentThreadRepository {
	constructor(private readonly threads: readonly CommentThread[]) {}

	async save(): Promise<void> {}

	async findByName(): Promise<Project | null> {
		return null;
	}

	async operationCounts(): Promise<ReadonlyMap<EntityId, number>> {
		return new Map();
	}

	async findById(threadId: EntityId): Promise<CommentThread | null> {
		return this.threads.find((thread) => thread.id === threadId) ?? null;
	}

	async listByProject(): Promise<readonly CommentThread[]> {
		return this.threads;
	}

	async delete(): Promise<boolean> {
		return false;
	}

	async deleteByProject(): Promise<void> {}
}

class StaticMembershipRepository implements ProjectMembershipRepository {
	constructor(private readonly memberships: readonly ProjectMembership[]) {}

	async save(): Promise<void> {}

	async findByName(): Promise<Project | null> {
		return null;
	}

	async operationCounts(): Promise<ReadonlyMap<EntityId, number>> {
		return new Map();
	}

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

function membership(userId: EntityId, role: 'owner' | 'editor' | 'viewer'): ProjectMembership {
	return ProjectMembership.create({
		projectId,
		userId,
		role,
		createdAt: new Date('2026-06-26T10:00:00.000Z'),
	});
}

function emptyMeta(input: PaginationInput): PaginatedResult<unknown>['meta'] {
	return {
		page: input.page,
		pageSize: input.pageSize,
		totalItems: 0,
		totalPages: 1,
	};
}
