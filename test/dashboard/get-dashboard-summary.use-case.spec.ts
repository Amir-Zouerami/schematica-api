import { describe, expect, it } from 'vitest';

import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type {
	ApiDocumentRevisionState,
	ApiDocumentRevisionSummaryState,
} from '@/modules/api-documents/domain/types/api-document-revision-state.interface';
import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';
import type { ProjectNotificationRepository } from '@/modules/notifications/application/types/project-notification-repository.interface';
import type { ProjectNotification } from '@/modules/notifications/domain/project-notification.entity';
import type { ProjectInvitationRepository } from '@/modules/project-invitations/application/types/project-invitation-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { PaginatedResult, PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import { GetDashboardSummaryUseCase } from '@/modules/dashboard/application/use-cases/get-dashboard-summary.use-case';
import { ProjectInvitation } from '@/modules/project-invitations/domain/project-invitation.entity';
import { Project } from '@/modules/projects/domain/project.entity';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createCurrentApiDocumentFixture } from '../fixtures/current-api-document.fixture';
import { rolesFromMemberships } from '../fixtures/project-roles.fixture';
import { provenAddress } from '../fixtures/proven-address.fixture';

const userId = createEntityId();
const firstProjectId = createEntityId();
const secondProjectId = createEntityId();

/** Dashboard summary prevents the frontend shell from painting inconsistent project/inbox counters. */
describe('GetDashboardSummaryUseCase', () => {
	it('returns project, invitation, and unread notification counts for the current actor', async () => {
		const dashboardDocument = createCurrentApiDocumentFixture({
			document: {
				openapi: '3.1.0',
				info: { title: 'داشبورد API', version: '1.2.0' },
				servers: [{ url: 'https://api.example.com' }],
				tags: [{ name: 'users' }],
				paths: {
					'/users/{id}': {
						get: {
							summary: 'Get user',
							responses: { '200': { description: 'ok' } },
						},
					},
				},
				components: {
					schemas: { User: { type: 'object' } },
					responses: { NotFound: { description: 'not found' } },
					securitySchemes: { BearerAuth: { type: 'http', scheme: 'bearer' } },
				},
				webhooks: {
					'user.created': { post: { responses: { '200': { description: 'ok' } } } },
				},
			},
		});

		const useCase = new GetDashboardSummaryUseCase(
			rolesFromMemberships(
				new StaticMembershipRepository([
					membership(firstProjectId, userId, 'owner'),
					membership(secondProjectId, userId, 'viewer'),
				]),
			),
			new StaticProjectRepository([
				project(firstProjectId, 'قدیمی', new Date('2026-06-20T10:00:00.000Z')),
				project(secondProjectId, 'جدید', new Date('2026-06-26T10:00:00.000Z')),
			]),
			new StaticApiDocumentRepository(
				new Map([[secondProjectId, { ...dashboardDocument, projectId: secondProjectId }]]),
			),
			new StaticNotificationRepository(
				new Map([
					[firstProjectId, 2],
					[secondProjectId, 1],
				]),
			),
			new StaticInvitationRepository([
				invitationFor('amir@example.com'),
				invitationFor('other@example.com'),
			]),
			new StaticClock(new Date('2026-06-26T12:00:00.000Z')),
			provenAddress('amir@example.com'),
		);

		const summary = await useCase.execute({
			actor: {
				userId,
				displayName: 'امیر',
				email: 'amir@example.com',
				systemRole: 'member',
				source: 'local-session',
			},
		});

		expect(summary.projectCount).toBe(2);
		expect(summary.pendingInvitationCount).toBe(1);
		expect(summary.unreadNotificationCount).toBe(3);
		expect(summary.recentProjects.map((item) => item.name)).toEqual(['جدید', 'قدیمی']);
		expect(summary.recentProjects[0]?.role).toBe('viewer');
		expect(summary.recentProjects[0]?.document).toEqual({
			revision: 1,
			title: 'داشبورد API',
			version: '1.2.0',
			openapiVersion: '3.1',
			pathCount: 1,
			operationCount: 1,
			schemaCount: 1,
			componentCount: 3,
			webhookCount: 1,
			updatedAt: '2026-01-01T00:00:00.000Z',
		});
		expect(summary.recentProjects[1]?.document).toBeNull();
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

	async findByName(): Promise<Project | null> {
		return null;
	}

	async operationCounts(): Promise<ReadonlyMap<EntityId, number>> {
		return new Map();
	}

	async findByProjectAndUser(
		projectId: EntityId,
		selectedUserId: EntityId,
	): Promise<ProjectMembership | null> {
		return (
			this.memberships.find(
				(membership) =>
					membership.projectId === projectId && membership.userId === selectedUserId,
			) ?? null
		);
	}

	async listByProjectId(projectId: EntityId): Promise<readonly ProjectMembership[]> {
		return this.memberships.filter((membership) => membership.projectId === projectId);
	}

	async listProjectIdsByUser(selectedUserId: EntityId): Promise<readonly EntityId[]> {
		return this.memberships
			.filter((membership) => membership.userId === selectedUserId)
			.map((membership) => membership.projectId);
	}

	async deleteByProjectAndUser(): Promise<void> {}

	async deleteByProjectId(): Promise<void> {}
}

class StaticProjectRepository implements ProjectRepository {
	constructor(private readonly projects: readonly Project[]) {}

	async save(): Promise<void> {}

	async findByName(): Promise<Project | null> {
		return null;
	}

	async operationCounts(): Promise<ReadonlyMap<EntityId, number>> {
		return new Map();
	}

	async findById(projectId: EntityId): Promise<Project | null> {
		return this.projects.find((projectItem) => projectItem.id === projectId) ?? null;
	}

	async list(input: PaginationInput): Promise<PaginatedResult<Project>> {
		return paginate(this.projects, input);
	}

	async listByIds(
		projectIds: readonly EntityId[],
		input: PaginationInput,
	): Promise<PaginatedResult<Project>> {
		return paginate(
			this.projects.filter((projectItem) => projectIds.includes(projectItem.id)),
			input,
		);
	}

	async delete(): Promise<boolean> {
		return false;
	}
}

class StaticApiDocumentRepository implements ApiDocumentRepository {
	constructor(private readonly documents: ReadonlyMap<EntityId, CurrentApiDocumentState>) {}

	async saveCurrentDocument(): Promise<void> {}

	async findCurrentByProjectId(projectId: EntityId): Promise<CurrentApiDocumentState | null> {
		return this.documents.get(projectId) ?? null;
	}

	async listRevisionsByProjectId(): Promise<readonly ApiDocumentRevisionSummaryState[]> {
		return [];
	}

	async findRevisionByProjectId(): Promise<ApiDocumentRevisionState | null> {
		return null;
	}
}

class StaticNotificationRepository implements ProjectNotificationRepository {
	constructor(private readonly unreadCounts: ReadonlyMap<EntityId, number>) {}

	async save(): Promise<void> {}

	async findByName(): Promise<Project | null> {
		return null;
	}

	async operationCounts(): Promise<ReadonlyMap<EntityId, number>> {
		return new Map();
	}

	async saveMany(): Promise<void> {}

	async findById(): Promise<ProjectNotification | null> {
		return null;
	}

	async listForRecipient(): Promise<PaginatedResult<ProjectNotification>> {
		return { items: [], meta: { page: 1, pageSize: 20, totalItems: 0, totalPages: 1 } };
	}

	async countUnreadByProject(projectId: EntityId): Promise<number> {
		return this.unreadCounts.get(projectId) ?? 0;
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

class StaticInvitationRepository implements ProjectInvitationRepository {
	constructor(private readonly invitations: readonly ProjectInvitation[]) {}

	async findById(): Promise<ProjectInvitation | null> {
		return null;
	}

	async findPendingByProjectAndEmail(): Promise<ProjectInvitation | null> {
		return null;
	}

	async listByProject(): Promise<readonly ProjectInvitation[]> {
		return [];
	}

	async listPendingByEmail(email: string, now: Date): Promise<readonly ProjectInvitation[]> {
		return this.invitations.filter(
			(invitation) => invitation.email === email && invitation.isPending(now),
		);
	}

	async save(): Promise<void> {}

	async findByName(): Promise<Project | null> {
		return null;
	}

	async operationCounts(): Promise<ReadonlyMap<EntityId, number>> {
		return new Map();
	}

	async deleteByProject(): Promise<void> {}
}

function paginate<TItem>(items: readonly TItem[], input: PaginationInput): PaginatedResult<TItem> {
	const start = (input.page - 1) * input.pageSize;
	const pageItems = items.slice(start, start + input.pageSize);
	return {
		items: pageItems,
		meta: {
			page: input.page,
			pageSize: input.pageSize,
			totalItems: items.length,
			totalPages: Math.max(1, Math.ceil(items.length / input.pageSize)),
		},
	};
}

function project(projectId: EntityId, name: string, updatedAt: Date): Project {
	return Project.rehydrate({
		id: projectId,
		namespaceId: defaultNamespaceId,
		name,
		description: null,
		validation: { lintPolicy: 'warn' },
		links: [],
		createdAt: new Date('2026-06-01T10:00:00.000Z'),
		updatedAt,
	});
}

function membership(
	projectId: EntityId,
	selectedUserId: EntityId,
	role: 'owner' | 'editor' | 'viewer',
): ProjectMembership {
	return ProjectMembership.create({
		projectId,
		userId: selectedUserId,
		role,
		createdAt: new Date('2026-06-01T10:00:00.000Z'),
	});
}

function invitationFor(email: string): ProjectInvitation {
	return ProjectInvitation.create({
		id: createEntityId(),
		projectId: createEntityId(),
		email,
		role: 'viewer',
		inviter: { userId: createEntityId(), displayName: 'Owner', email: 'owner@example.com' },
		createdAt: new Date('2026-06-25T10:00:00.000Z'),
		expiresAt: new Date('2026-07-25T10:00:00.000Z'),
	});
}
