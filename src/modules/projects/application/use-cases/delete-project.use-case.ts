import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import type { ApiEnvironmentRepository } from '@/modules/api-environments/application/types/api-environment-repository.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { CommentThreadRepository } from '@/modules/comments/application/types/comment-thread-repository.interface';
import type { ExportJobRepository } from '@/modules/exports/application/types/export-job-repository.interface';
import type { ProjectNotificationRepository } from '@/modules/notifications/application/types/project-notification-repository.interface';
import type { ProjectInvitationRepository } from '@/modules/project-invitations/application/types/project-invitation-repository.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_MEMBERSHIP_REPOSITORY } from '@/modules/access-control/application/tokens/access-control.tokens';
import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { API_ENVIRONMENT_REPOSITORY } from '@/modules/api-environments/application/tokens/api-environments.tokens';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { COMMENT_THREAD_REPOSITORY } from '@/modules/comments/application/tokens/comments.tokens';
import { EXPORT_JOB_REPOSITORY } from '@/modules/exports/application/tokens/exports.tokens';
import { PROJECT_NOTIFICATION_REPOSITORY } from '@/modules/notifications/application/tokens/notifications.tokens';
import { PROJECT_INVITATION_REPOSITORY } from '@/modules/project-invitations/application/tokens/project-invitations.tokens';
import { projectEtag } from '@/modules/projects/domain/project-etag';
import { ApplicationError } from '@/shared/application/application-error';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { DeleteProjectCommand } from '../types/delete-project.command';
import type { ProjectRepository } from '../types/project-repository.interface';

import { PROJECT_REPOSITORY } from '../types/project-repository.token';

/**
 * Deletes a project shell after owner-level authorization. Related collaboration artifacts are
 * removed through repository ports so the future SQL implementation can replace this with real
 * cascading transaction semantics without changing controller behavior.
 */
@Injectable()
export class DeleteProjectUseCase implements UseCase<DeleteProjectCommand, void> {
	constructor(
		@Inject(PROJECT_REPOSITORY) private readonly projectRepository: ProjectRepository,
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
		@Inject(API_ENVIRONMENT_REPOSITORY)
		private readonly environments: ApiEnvironmentRepository,
		@Inject(COMMENT_THREAD_REPOSITORY)
		private readonly commentThreads: CommentThreadRepository,
		@Inject(PROJECT_NOTIFICATION_REPOSITORY)
		private readonly notifications: ProjectNotificationRepository,
		@Inject(PROJECT_INVITATION_REPOSITORY)
		private readonly invitations: ProjectInvitationRepository,
		@Inject(EXPORT_JOB_REPOSITORY)
		private readonly exportJobs: ExportJobRepository,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
	) {}

	async execute(command: DeleteProjectCommand): Promise<void> {
		await this.authorizeProjectAction.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'project.delete',
		});

		await this.transactions.withTransaction(
			async () => {
				const project = await this.projectRepository.findById(command.projectId);
				if (project === null) {
					throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');
				}
				if (projectEtag(project.updatedAt.toISOString()) !== command.expectedEtag) {
					throw new ApplicationError(
						'PRECONDITION_FAILED',
						'The project changed since it was loaded.',
					);
				}
				const deleted = await this.projectRepository.delete(command.projectId);
				if (!deleted) {
					throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');
				}

				await this.memberships.deleteByProjectId(command.projectId);
				await this.environments.deleteByProject(command.projectId);
				await this.commentThreads.deleteByProject(command.projectId);
				await this.notifications.deleteByProject(command.projectId);
				await this.invitations.deleteByProject(command.projectId);
				await this.exportJobs.deleteByProject(command.projectId);
				// Kept after the project is gone: this is the record that it existed.
				await this.audit.execute({
					projectId: command.projectId,
					action: 'project.deleted',
					actor: {
						type: 'user',
						id: command.actor.userId,
						displayName: command.actor.displayName,
					},
					subject: { type: 'project', id: command.projectId },
					summary: `Deleted the project ${project.name}.`,
				});
			},
			{ label: 'project.delete' },
		);
	}
}
