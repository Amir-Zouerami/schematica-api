import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_MEMBERSHIP_REPOSITORY } from '@/modules/access-control/application/tokens/access-control.tokens';
import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import {
	normalizeInvitationEmail,
	ProjectInvitation,
} from '@/modules/project-invitations/domain/project-invitation.entity';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';
import { createEntityId } from '@/shared/domain/entity-id';

import type { CreateProjectInvitationCommand } from '../types/create-project-invitation.command';
import type { ProjectInvitationReadModel } from '../types/project-invitation-read-model.interface';
import type { ProjectInvitationRepository } from '../types/project-invitation-repository.interface';

import { toProjectInvitationReadModel } from '../project-invitation.mapper';
import { toProjectInvitationInviter } from '../support/project-invitation-actor.mapper';
import { PROJECT_INVITATION_REPOSITORY } from '../tokens/project-invitations.tokens';

const invitationLifetimeDays = 14;

/**
 * Creates a project invitation instead of silently granting access. The target email is normalized
 * here so duplicate pending invitations are blocked even when users type mixed-case addresses.
 */
@Injectable()
export class CreateProjectInvitationUseCase implements UseCase<
	CreateProjectInvitationCommand,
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
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
	) {}

	async execute(command: CreateProjectInvitationCommand): Promise<ProjectInvitationReadModel> {
		await this.authorizeProjectAction.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'project.invitations.manage',
		});

		return this.transactions.withTransaction(
			async () => {
				const now = this.clock.now();
				const email = normalizeInvitationEmail(command.email);
				const existingMember = await this.memberships.findByProjectAndUser(
					command.projectId,
					command.actor.userId,
				);
				const pending = await this.invitations.findPendingByProjectAndEmail(
					command.projectId,
					email,
					now,
				);
				if (pending !== null) {
					throw new ApplicationError(
						'RESOURCE_CONFLICT',
						'A pending invitation already exists for this email address.',
					);
				}

				const actorEmail =
					command.actor.email === null
						? null
						: normalizeInvitationEmail(command.actor.email);
				if (existingMember !== null && actorEmail === email) {
					throw new ApplicationError(
						'VALIDATION_FAILED',
						'Invite another email address instead of your own current account.',
					);
				}

				const invitation = ProjectInvitation.create({
					id: createEntityId(),
					projectId: command.projectId,
					email,
					role: command.role,
					inviter: toProjectInvitationInviter(command.actor),
					createdAt: now,
					expiresAt: new Date(
						now.getTime() + invitationLifetimeDays * 24 * 60 * 60 * 1000,
					),
				});

				await this.invitations.save(invitation);
				await this.audit.execute({
					projectId: command.projectId,
					action: 'project_invitation.created',
					actor: toAuditActor(command.actor),
					subject: { type: 'project_invitation', id: invitation.id },
					summary: `Invitation created for ${email}.`,
					metadata: { email, role: command.role },
				});

				return toProjectInvitationReadModel(invitation);
			},
			{ label: 'create-project-invitation' },
		);
	}
}
