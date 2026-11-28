import { Inject, Injectable } from '@nestjs/common';

import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { ProvenEmailAddresses } from '@/shared/application/types/proven-email-addresses.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_MEMBERSHIP_REPOSITORY } from '@/modules/access-control/application/tokens/access-control.tokens';
import { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { normalizeInvitationEmail } from '@/modules/project-invitations/domain/project-invitation.entity';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { PROVEN_EMAIL_ADDRESSES } from '@/shared/application/tokens/proven-email-addresses.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { AcceptProjectInvitationCommand } from '../types/accept-project-invitation.command';
import type { ProjectInvitationReadModel } from '../types/project-invitation-read-model.interface';
import type { ProjectInvitationRepository } from '../types/project-invitation-repository.interface';

import { toProjectInvitationReadModel } from '../project-invitation.mapper';
import { strongestProjectRole } from '../support/project-role-rank';
import { PROJECT_INVITATION_REPOSITORY } from '../tokens/project-invitations.tokens';

/**
 * Accepts an invitation and grants project membership in one application transaction. Existing
 * stronger roles are preserved so accepting an old viewer invitation cannot downgrade an owner.
 */
@Injectable()
export class AcceptProjectInvitationUseCase implements UseCase<
	AcceptProjectInvitationCommand,
	ProjectInvitationReadModel
> {
	constructor(
		@Inject(PROJECT_INVITATION_REPOSITORY)
		private readonly invitations: ProjectInvitationRepository,
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
		@Inject(PROVEN_EMAIL_ADDRESSES)
		private readonly addresses: ProvenEmailAddresses,
	) {}

	async execute(command: AcceptProjectInvitationCommand): Promise<ProjectInvitationReadModel> {
		// Only a confirmed address counts: otherwise registering it would be enough to take the place.
		const actorEmail = await this.addresses.findProvenAddress(command.actor.userId);
		if (actorEmail === null) {
			throw new ApplicationError(
				'FORBIDDEN',
				'Confirm your email address before accepting invitations.',
			);
		}

		return this.transactions.withTransaction(
			async () => {
				const invitation = await this.invitations.findById(command.invitationId);
				if (invitation === null) {
					throw new ApplicationError(
						'RESOURCE_NOT_FOUND',
						'Project invitation was not found.',
					);
				}

				const now = this.clock.now();
				const accepted = invitation.accept({
					userId: command.actor.userId,
					actorEmail: normalizeInvitationEmail(actorEmail),
					acceptedAt: now,
				});
				const existingMembership = await this.memberships.findByProjectAndUser(
					accepted.projectId,
					command.actor.userId,
				);

				if (existingMembership === null) {
					await this.memberships.save(
						ProjectMembership.create({
							projectId: accepted.projectId,
							userId: command.actor.userId,
							role: accepted.role,
							createdAt: now,
						}),
					);
				} else {
					const nextRole = strongestProjectRole(existingMembership.role, accepted.role);
					await this.memberships.save(existingMembership.changeRole(nextRole, now));
				}

				await this.invitations.save(accepted);
				await this.audit.execute({
					projectId: accepted.projectId,
					action: 'project_invitation.accepted',
					actor: toAuditActor(command.actor),
					subject: { type: 'project_invitation', id: accepted.id },
					summary: `${command.actor.displayName} accepted a project invitation.`,
					metadata: { email: accepted.email, role: accepted.role },
				});

				return toProjectInvitationReadModel(accepted);
			},
			{ label: 'accept-project-invitation' },
		);
	}
}
