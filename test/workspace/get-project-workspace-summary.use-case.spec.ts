import { describe, expect, it } from 'vitest';

import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type {
	ApiDocumentRevisionState,
	ApiDocumentRevisionSummaryState,
} from '@/modules/api-documents/domain/types/api-document-revision-state.interface';
import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';
import type { ApiEnvironmentRepository } from '@/modules/api-environments/application/types/api-environment-repository.interface';
import type { ApiEnvironmentVariableState } from '@/modules/api-environments/domain/types/api-environment-variable-state.interface';
import type { CommentThreadRepository } from '@/modules/comments/application/types/comment-thread-repository.interface';
import type { ExportJobRepository } from '@/modules/exports/application/types/export-job-repository.interface';
import type { ExportJobSummary } from '@/modules/exports/application/types/export-job-summary.interface';
import type { ExportJob } from '@/modules/exports/domain/export-job.entity';
import type { ImportJobRepository } from '@/modules/imports/application/types/import-job-repository.interface';
import type { ProjectNotificationRepository } from '@/modules/notifications/application/types/project-notification-repository.interface';
import type { ProjectNotification } from '@/modules/notifications/domain/project-notification.entity';
import type { ProjectInvitationRepository } from '@/modules/project-invitations/application/types/project-invitation-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { PaginatedResult, PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import { ApiEnvironment } from '@/modules/api-environments/domain/api-environment.entity';
import { CommentThread } from '@/modules/comments/domain/comment-thread.entity';
import { toExportJobSummary } from '@/modules/exports/application/support/export-job-summary.mapper';
import { ImportJob } from '@/modules/imports/domain/import-job.entity';
import { ProjectInvitation } from '@/modules/project-invitations/domain/project-invitation.entity';
import { Project } from '@/modules/projects/domain/project.entity';
import { GetProjectWorkspaceSummaryUseCase } from '@/modules/workspace/application/use-cases/get-project-workspace-summary.use-case';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createCurrentApiDocumentFixture } from '../fixtures/current-api-document.fixture';
import { rolesFromMemberships } from '../fixtures/project-roles.fixture';

const projectId = createEntityId();
const actorUserId = createEntityId();
const otherUserId = createEntityId();

/** Workspace summary gives the future frontend one consistent project hydration contract. */
describe('GetProjectWorkspaceSummaryUseCase', () => {
	it('returns project capability, document metadata, and workspace counters', async () => {
		const document = createCurrentApiDocumentFixture({
			title: 'Persian API',
			document: {
				openapi: '3.1.0',
				info: { title: 'Persian API', version: '1.0.0' },
				servers: [{ url: 'https://api.example.com' }],
				tags: [{ name: 'users' }, { name: 'billing' }],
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
					parameters: { Locale: { name: 'locale', in: 'query' } },
					securitySchemes: { BearerAuth: { type: 'http', scheme: 'bearer' } },
				},
				webhooks: {
					'user.created': { post: { responses: { '200': { description: 'ok' } } } },
				},
			},
		});
		const useCase = new GetProjectWorkspaceSummaryUseCase(
			new StaticProjectRepository(project(projectId)),
			rolesFromMemberships(
				new StaticMembershipRepository([membership(projectId, actorUserId, 'editor')]),
			),
			new StaticMembershipRepository([
				membership(projectId, actorUserId, 'editor'),
				membership(projectId, otherUserId, 'viewer'),
			]),
			new StaticApiDocumentRepository({ ...document, projectId }),
			new StaticApiEnvironmentRepository([
				apiEnvironment(projectId, 'Production', [
					{
						key: 'baseUrl',
						value: 'https://api.example.com',
						enabled: true,
						secret: false,
						description: null,
					},
					{
						key: 'API_TOKEN',
						value: 'secret',
						enabled: true,
						secret: true,
						description: 'توکن',
					},
				]),
			]),
			new StaticCommentThreadRepository([
				commentThread(projectId, false, 'متن باز'),
				commentThread(projectId, true, 'متن بسته'),
			]),
			new StaticNotificationRepository(3),
			new StaticInvitationRepository([
				invitation(projectId, 'new@example.com', new Date('2026-07-20T00:00:00.000Z')),
				invitation(projectId, 'old@example.com', new Date('2026-06-01T00:00:00.000Z')),
			]),
			new StaticImportJobRepository([
				importJob(projectId, 'previewed'),
				importJob(projectId, 'applied'),
			]),
			new StaticExportJobRepository([]),
			new StaticClock(new Date('2026-06-26T12:00:00.000Z')),
		);

		const result = await useCase.execute({
			projectId,
			actor: {
				userId: actorUserId,
				displayName: 'امیر',
				email: 'amir@example.com',
				systemRole: 'member',
				source: 'local-session',
			},
		});

		expect(result.actor.role).toBe('editor');
		expect(result.actor.permissions).toContain('api_document.update');
		expect(result.document?.title).toBe('Persian API');
		expect(result.document?.etag).toBe('W/"api-document-revision-1"');
		expect(result.document?.componentCount).toBe(3);
		expect(result.document?.componentGroups).toEqual([
			{ kind: 'schemas', count: 1 },
			{ kind: 'parameters', count: 1 },
			{ kind: 'securitySchemes', count: 1 },
		]);
		expect(result.document?.webhookCount).toBe(1);
		expect(result.document?.serverCount).toBe(1);
		expect(result.document?.tagCount).toBe(2);
		expect(result.document?.securitySchemeCount).toBe(1);
		expect(result.latestExport).toBeNull();
		expect(result.counts).toEqual({
			memberCount: 2,
			openCommentThreadCount: 1,
			unreadNotificationCount: 3,
			pendingInvitationCount: 1,
			previewImportCount: 1,
			exportCount: 0,
			environmentCount: 1,
			componentCount: 3,
			webhookCount: 1,
			enabledEnvironmentVariableCount: 2,
			secretEnvironmentVariableCount: 1,
		});
	});
});

class StaticClock implements Clock {
	constructor(private readonly currentDate: Date) {}

	now(): Date {
		return this.currentDate;
	}
}

class StaticProjectRepository implements ProjectRepository {
	constructor(private readonly storedProject: Project) {}

	async save(): Promise<void> {}

	async findByName(): Promise<Project | null> {
		return null;
	}

	async operationCounts(): Promise<ReadonlyMap<EntityId, number>> {
		return new Map();
	}

	async findById(selectedProjectId: EntityId): Promise<Project | null> {
		return selectedProjectId === this.storedProject.id ? this.storedProject : null;
	}

	async list(input: PaginationInput): Promise<PaginatedResult<Project>> {
		return paginate([this.storedProject], input);
	}

	async listByIds(
		projectIds: readonly EntityId[],
		input: PaginationInput,
	): Promise<PaginatedResult<Project>> {
		return paginate(
			projectIds.includes(this.storedProject.id) ? [this.storedProject] : [],
			input,
		);
	}

	async delete(): Promise<boolean> {
		return false;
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
		selectedProjectId: EntityId,
		userId: EntityId,
	): Promise<ProjectMembership | null> {
		return (
			this.memberships.find(
				(item) => item.projectId === selectedProjectId && item.userId === userId,
			) ?? null
		);
	}

	async listByProjectId(selectedProjectId: EntityId): Promise<readonly ProjectMembership[]> {
		return this.memberships.filter((item) => item.projectId === selectedProjectId);
	}

	async listProjectIdsByUser(userId: EntityId): Promise<readonly EntityId[]> {
		return this.memberships
			.filter((item) => item.userId === userId)
			.map((item) => item.projectId);
	}

	async deleteByProjectAndUser(): Promise<void> {}

	async deleteByProjectId(): Promise<void> {}
}

class StaticApiDocumentRepository implements ApiDocumentRepository {
	constructor(private readonly document: CurrentApiDocumentState) {}

	async saveCurrentDocument(): Promise<void> {}

	async findCurrentByProjectId(
		selectedProjectId: EntityId,
	): Promise<CurrentApiDocumentState | null> {
		return selectedProjectId === this.document.projectId ? this.document : null;
	}

	async listRevisionsByProjectId(): Promise<readonly ApiDocumentRevisionSummaryState[]> {
		return [];
	}

	async findRevisionByProjectId(): Promise<ApiDocumentRevisionState | null> {
		return null;
	}
}

class StaticApiEnvironmentRepository implements ApiEnvironmentRepository {
	constructor(private readonly environments: readonly ApiEnvironment[]) {}

	async save(): Promise<void> {}

	async findByName(): Promise<Project | null> {
		return null;
	}

	async operationCounts(): Promise<ReadonlyMap<EntityId, number>> {
		return new Map();
	}

	async findById(): Promise<ApiEnvironment | null> {
		return null;
	}

	async findByProjectAndName(): Promise<ApiEnvironment | null> {
		return null;
	}

	async listByProject(selectedProjectId: EntityId): Promise<readonly ApiEnvironment[]> {
		return this.environments.filter(
			(environment) => environment.projectId === selectedProjectId,
		);
	}

	async delete(): Promise<boolean> {
		return false;
	}

	async deleteByProject(): Promise<void> {}
}

class StaticCommentThreadRepository implements CommentThreadRepository {
	constructor(private readonly threads: readonly CommentThread[]) {}

	async save(): Promise<void> {}

	async findByName(): Promise<Project | null> {
		return null;
	}

	async operationCounts(): Promise<ReadonlyMap<EntityId, number>> {
		return new Map();
	}

	async findById(): Promise<CommentThread | null> {
		return null;
	}

	async listByProject(input: {
		readonly projectId: EntityId;
		readonly includeResolved: boolean;
		readonly resourceKey?: string;
	}): Promise<readonly CommentThread[]> {
		return this.threads.filter((thread) => {
			const state = thread.toState();
			return (
				state.projectId === input.projectId && (input.includeResolved || !state.resolved)
			);
		});
	}

	async delete(): Promise<boolean> {
		return false;
	}

	async deleteByProject(): Promise<void> {}
}

class StaticNotificationRepository implements ProjectNotificationRepository {
	constructor(private readonly unreadCount: number) {}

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

	async countUnreadByProject(): Promise<number> {
		return this.unreadCount;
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

	async listByProject(selectedProjectId: EntityId): Promise<readonly ProjectInvitation[]> {
		return this.invitations.filter((item) => item.projectId === selectedProjectId);
	}

	async listPendingByEmail(): Promise<readonly ProjectInvitation[]> {
		return [];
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

class StaticImportJobRepository implements ImportJobRepository {
	constructor(private readonly importJobs: readonly ImportJob[]) {}

	async save(): Promise<void> {}

	async findByName(): Promise<Project | null> {
		return null;
	}

	async operationCounts(): Promise<ReadonlyMap<EntityId, number>> {
		return new Map();
	}

	async findById(): Promise<ImportJob | null> {
		return null;
	}

	async listByProjectId(selectedProjectId: EntityId): Promise<readonly ImportJob[]> {
		return this.importJobs.filter((item) => item.projectId === selectedProjectId);
	}
}

class StaticExportJobRepository implements ExportJobRepository {
	constructor(private readonly exportJobs: readonly ExportJob[]) {}

	async save(): Promise<void> {}

	async findByName(): Promise<Project | null> {
		return null;
	}

	async operationCounts(): Promise<ReadonlyMap<EntityId, number>> {
		return new Map();
	}

	async findById(): Promise<ExportJob | null> {
		return null;
	}

	async listByProjectId(selectedProjectId: EntityId): Promise<readonly ExportJob[]> {
		return this.exportJobs.filter((item) => item.projectId === selectedProjectId);
	}

	async listSummariesByProjectId(
		selectedProjectId: EntityId,
	): Promise<readonly ExportJobSummary[]> {
		return (await this.listByProjectId(selectedProjectId)).map(toExportJobSummary);
	}

	async deleteByProject(): Promise<void> {}
}

function project(selectedProjectId: EntityId): Project {
	return Project.rehydrate({
		id: selectedProjectId,
		namespaceId: defaultNamespaceId,
		name: 'Schematica',
		description: 'API docs',
		validation: { lintPolicy: 'warn' },
		links: [],
		createdAt: new Date('2026-06-01T00:00:00.000Z'),
		updatedAt: new Date('2026-06-26T00:00:00.000Z'),
	});
}

function membership(
	selectedProjectId: EntityId,
	userId: EntityId,
	role: 'owner' | 'editor' | 'viewer',
): ProjectMembership {
	return ProjectMembership.create({
		projectId: selectedProjectId,
		userId,
		role,
		createdAt: new Date('2026-06-01T00:00:00.000Z'),
	});
}

function apiEnvironment(
	selectedProjectId: EntityId,
	name: string,
	variables: readonly ApiEnvironmentVariableState[],
): ApiEnvironment {
	return ApiEnvironment.create(
		selectedProjectId,
		{ name, description: 'محیط تست', variables },
		new Date('2026-06-10T00:00:00.000Z'),
	);
}

function commentThread(
	selectedProjectId: EntityId,
	resolved: boolean,
	body: string,
): CommentThread {
	const thread = CommentThread.create({
		projectId: selectedProjectId,
		author: { userId: actorUserId, displayName: 'امیر', email: 'amir@example.com' },
		thread: { kind: 'project', body },
		now: new Date('2026-06-20T00:00:00.000Z'),
	});
	return resolved
		? thread.resolve(
				{ userId: actorUserId, displayName: 'امیر', email: 'amir@example.com' },
				new Date('2026-06-21T00:00:00.000Z'),
			)
		: thread;
}

function invitation(
	selectedProjectId: EntityId,
	email: string,
	expiresAt: Date,
): ProjectInvitation {
	return ProjectInvitation.create({
		id: createEntityId(),
		projectId: selectedProjectId,
		email,
		role: 'viewer',
		inviter: { userId: actorUserId, displayName: 'امیر', email: 'amir@example.com' },
		createdAt: new Date('2026-06-20T00:00:00.000Z'),
		expiresAt,
	});
}

function importJob(selectedProjectId: EntityId, status: 'previewed' | 'applied'): ImportJob {
	const job = ImportJob.create({
		projectId: selectedProjectId,
		sourceFormat: 'openapi-json',
		document: createCurrentApiDocumentFixture().document,
		warnings: [],
		createdAt: new Date('2026-06-20T00:00:00.000Z'),
	});
	return status === 'applied' ? job.markApplied(new Date('2026-06-21T00:00:00.000Z')) : job;
}

function paginate<TItem>(items: readonly TItem[], input: PaginationInput): PaginatedResult<TItem> {
	return {
		items: items.slice((input.page - 1) * input.pageSize, input.page * input.pageSize),
		meta: {
			page: input.page,
			pageSize: input.pageSize,
			totalItems: items.length,
			totalPages: 1,
		},
	};
}
