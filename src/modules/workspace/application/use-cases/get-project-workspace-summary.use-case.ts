import { Inject, Injectable } from '@nestjs/common';

import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';
import { getProjectPermissionsForRole } from '@/modules/access-control/domain/project-permissions';
import { PROJECT_MEMBERSHIP_REPOSITORY } from '@/modules/access-control/application/tokens/access-control.tokens';
import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { API_ENVIRONMENT_REPOSITORY } from '@/modules/api-environments/application/tokens/api-environments.tokens';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ApiEnvironmentRepository } from '@/modules/api-environments/application/types/api-environment-repository.interface';
import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';
import { collectOpenApiDocumentMetrics } from '@/modules/openapi-core/domain/openapi-document-metrics';
import { COMMENT_THREAD_REPOSITORY } from '@/modules/comments/application/tokens/comments.tokens';
import type { CommentThreadRepository } from '@/modules/comments/application/types/comment-thread-repository.interface';
import { EXPORT_JOB_REPOSITORY } from '@/modules/exports/application/tokens/exports.tokens';
import type { ExportJobRepository } from '@/modules/exports/application/types/export-job-repository.interface';
import { IMPORT_JOB_REPOSITORY } from '@/modules/imports/application/tokens/imports.tokens';
import type { ImportJobRepository } from '@/modules/imports/application/types/import-job-repository.interface';
import { PROJECT_NOTIFICATION_REPOSITORY } from '@/modules/notifications/application/tokens/notifications.tokens';
import type { ProjectNotificationRepository } from '@/modules/notifications/application/types/project-notification-repository.interface';
import { PROJECT_INVITATION_REPOSITORY } from '@/modules/project-invitations/application/tokens/project-invitations.tokens';
import type { ProjectInvitationRepository } from '@/modules/project-invitations/application/types/project-invitation-repository.interface';
import { toProjectReadModel } from '@/modules/projects/application/project.mapper';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { GetProjectWorkspaceSummaryQuery } from '../types/get-project-workspace-summary.query';
import type { ProjectWorkspaceSummaryReadModel } from '../types/project-workspace-summary.result';

/**
 * Hydrates the editor shell with a consistent project snapshot. The frontend should use this endpoint
 * after route entry so role capability, document metadata, inbox badges, import state, and discussion
 * badges are derived from one backend read path instead of several racing calls.
 */
@Injectable()
export class GetProjectWorkspaceSummaryUseCase implements UseCase<
	GetProjectWorkspaceSummaryQuery,
	ProjectWorkspaceSummaryReadModel
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly apiDocuments: ApiDocumentRepository,
		@Inject(API_ENVIRONMENT_REPOSITORY)
		private readonly environments: ApiEnvironmentRepository,
		@Inject(COMMENT_THREAD_REPOSITORY)
		private readonly commentThreads: CommentThreadRepository,
		@Inject(PROJECT_NOTIFICATION_REPOSITORY)
		private readonly notifications: ProjectNotificationRepository,
		@Inject(PROJECT_INVITATION_REPOSITORY)
		private readonly invitations: ProjectInvitationRepository,
		@Inject(IMPORT_JOB_REPOSITORY)
		private readonly imports: ImportJobRepository,
		@Inject(EXPORT_JOB_REPOSITORY)
		private readonly exportJobs: ExportJobRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
	) {}

	async execute(
		query: GetProjectWorkspaceSummaryQuery,
	): Promise<ProjectWorkspaceSummaryReadModel> {
		const project = await this.projects.findById(query.projectId);
		if (project === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');
		}

		const membership = await this.memberships.findByProjectAndUser(
			query.projectId,
			query.actor.userId,
		);
		if (membership === null) {
			throw new ApplicationError('FORBIDDEN', 'You are not a member of this project.');
		}

		const [
			members,
			document,
			openComments,
			unreadNotificationCount,
			invitations,
			imports,
			exportJobs,
			environments,
		] = await Promise.all([
			this.memberships.listByProjectId(query.projectId),
			this.apiDocuments.findCurrentByProjectId(query.projectId),
			this.commentThreads.listByProject({
				projectId: query.projectId,
				includeResolved: false,
			}),
			this.notifications.countUnreadByProject(query.projectId, query.actor.userId),
			this.invitations.listByProject(query.projectId),
			this.imports.listByProjectId(query.projectId),
			this.exportJobs.listByProjectId(query.projectId),
			this.environments.listByProject(query.projectId),
		]);
		const now = this.clock.now();
		const documentMetrics =
			document === null ? null : collectOpenApiDocumentMetrics(document.document.document);
		const environmentVariables = environments.flatMap((environment) => [
			...environment.variables,
		]);

		return {
			project: toProjectReadModel(project),
			actor: {
				role: membership.role,
				permissions: getProjectPermissionsForRole(membership.role),
			},
			document:
				document === null || documentMetrics === null
					? null
					: {
							revision: document.revision,
							etag: formatApiDocumentEtag(document.revision),
							title: document.document.title,
							version: document.document.version,
							openapiVersion: document.document.openapiVersion,
							pathCount: documentMetrics.pathCount,
							operationCount: documentMetrics.operationCount,
							schemaCount: documentMetrics.schemaCount,
							componentCount: documentMetrics.componentCount,
							componentGroups: documentMetrics.componentGroups,
							webhookCount: documentMetrics.webhookCount,
							serverCount: documentMetrics.serverCount,
							tagCount: documentMetrics.tagCount,
							securitySchemeCount: documentMetrics.securitySchemeCount,
							updatedAt: document.updatedAt.toISOString(),
						},
			latestExport:
				exportJobs[0] === undefined
					? null
					: {
							id: exportJobs[0].id,
							format: exportJobs[0].artifact.format,
							fileName: exportJobs[0].artifact.fileName,
							generatedAt: exportJobs[0].artifact.metadata.generatedAt,
						},
			counts: {
				memberCount: members.length,
				openCommentThreadCount: openComments.length,
				unreadNotificationCount,
				pendingInvitationCount: invitations.filter((invitation) =>
					invitation.isPending(now),
				).length,
				previewImportCount: imports.filter((importJob) => importJob.status === 'previewed')
					.length,
				exportCount: exportJobs.length,
				environmentCount: environments.length,
				componentCount: documentMetrics?.componentCount ?? 0,
				webhookCount: documentMetrics?.webhookCount ?? 0,
				enabledEnvironmentVariableCount: environmentVariables.filter(
					(variable) => variable.enabled,
				).length,
				secretEnvironmentVariableCount: environmentVariables.filter(
					(variable) => variable.secret,
				).length,
			},
		};
	}
}
