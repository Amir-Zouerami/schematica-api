import { Inject, Injectable } from '@nestjs/common';

import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ProjectInvitationRepository } from '../types/project-invitation-repository.interface';
import type { RevokeProjectInvitationCommand } from '../types/revoke-project-invitation.command';

import { toAuditActor } from '../support/project-invitation-actor.mapper';
import { PROJECT_INVITATION_REPOSITORY } from '../tokens/project-invitations.tokens';

/** Revokes a pending project invitation without deleting its audit-visible state. */
@Injectable()
export class RevokeProjectInvitationUseCase implements UseCase<
	RevokeProjectInvitationCommand,
	void
> {
	constructor(
		@Inject(PROJECT_INVITATION_REPOSITORY)
		private readonly invitations: ProjectInvitationRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		private readonly authorizeProjectAction: AuthorizeProjectActionUseCase,
		private readonly audit: RecordAuditEventUseCase,
	) {}

	async execute(command: RevokeProjectInvitationCommand): Promise<void> {
		await this.authorizeProjectAction.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'project.invitations.manage',
		});

		await this.transactions.withTransaction(
			async () => {
				const invitation = await this.invitations.findById(command.invitationId);
				if (invitation === null || invitation.projectId !== command.projectId) {
					throw new ApplicationError(
						'RESOURCE_NOT_FOUND',
						'Project invitation was not found.',
					);
				}

				const revoked = invitation.revoke(this.clock.now());
				await this.invitations.save(revoked);
				await this.audit.execute({
					projectId: command.projectId,
					action: 'project_invitation.revoked',
					actor: toAuditActor(command.actor),
					subject: { type: 'project_invitation', id: invitation.id },
					summary: `Invitation for ${invitation.email} was revoked.`,
					metadata: { email: invitation.email, role: invitation.role },
				});
			},
			{ label: 'revoke-project-invitation' },
		);
	}
}
