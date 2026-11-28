import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { ApplicationError } from '@/shared/application/application-error';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { DeleteProjectMembershipCommand } from '../types/delete-project-membership.command';
import type { ProjectMembershipRepository } from '../types/project-membership-repository.interface';

import { PROJECT_MEMBERSHIP_REPOSITORY } from '../tokens/access-control.tokens';

/**
 * Removes a direct project membership while preserving the mandatory owner invariant. This endpoint
 * intentionally deletes only direct memberships; team-based access can be layered later.
 */
@Injectable()
export class DeleteProjectMembershipUseCase implements UseCase<
	DeleteProjectMembershipCommand,
	void
> {
	constructor(
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
	) {}

	async execute(command: DeleteProjectMembershipCommand): Promise<void> {
		await this.authorizeProjectAction.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'project.members.manage',
		});

		return this.transactions.withTransaction(
			async () => {
				const existing = await this.memberships.findByProjectAndUser(
					command.projectId,
					command.targetUserId,
				);
				if (existing === null) {
					throw new ApplicationError(
						'RESOURCE_NOT_FOUND',
						'Project membership was not found.',
					);
				}

				if (existing.role === 'owner') {
					const projectMemberships = await this.memberships.listByProjectId(
						command.projectId,
					);
					const otherOwnerExists = projectMemberships.some(
						(membership) =>
							membership.userId !== command.targetUserId &&
							membership.role === 'owner',
					);
					if (!otherOwnerExists) {
						throw new ApplicationError(
							'RESOURCE_CONFLICT',
							'A project must keep at least one owner.',
						);
					}
				}

				await this.memberships.deleteByProjectAndUser(
					command.projectId,
					command.targetUserId,
				);
				await this.audit.execute({
					projectId: command.projectId,
					action: 'project.access_updated',
					actor: toAuditActor(command.actor),
					subject: { type: 'project', id: command.projectId },
					summary: 'Removed a member.',
					metadata: { userId: command.targetUserId },
				});
			},
			{ label: 'project_membership.delete' },
		);
	}
}
