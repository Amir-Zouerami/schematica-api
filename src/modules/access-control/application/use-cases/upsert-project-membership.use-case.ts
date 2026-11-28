import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ProjectMembershipReadModel } from '../types/project-membership-read-model.interface';
import type { ProjectMembershipRepository } from '../types/project-membership-repository.interface';
import type { UpsertProjectMembershipCommand } from '../types/upsert-project-membership.command';

import { toProjectMembershipReadModel } from '../project-membership.mapper';
import { PROJECT_MEMBERSHIP_REPOSITORY } from '../tokens/access-control.tokens';

/**
 * Grants or changes a project member role. The use-case protects the last owner invariant here so
 * storage adapters never need to understand project ownership semantics.
 */
@Injectable()
export class UpsertProjectMembershipUseCase implements UseCase<
	UpsertProjectMembershipCommand,
	ProjectMembershipReadModel
> {
	constructor(
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
	) {}

	async execute(command: UpsertProjectMembershipCommand): Promise<ProjectMembershipReadModel> {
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
				if (existing !== null) {
					if (existing.role === 'owner' && command.role !== 'owner') {
						await this.assertAnotherOwnerExists(
							command.projectId,
							command.targetUserId,
						);
					}

					const changed = existing.changeRole(command.role, this.clock.now());
					await this.memberships.save(changed);
					await this.record(command);
					return toProjectMembershipReadModel(changed);
				}

				const membership = ProjectMembership.create({
					projectId: command.projectId,
					userId: command.targetUserId,
					role: command.role,
					createdAt: this.clock.now(),
				});

				await this.memberships.save(membership);
				await this.record(command);
				return toProjectMembershipReadModel(membership);
			},
			{ label: 'project_membership.upsert' },
		);
	}

	private record(command: UpsertProjectMembershipCommand): Promise<unknown> {
		return this.audit.execute({
			projectId: command.projectId,
			action: 'project.access_updated',
			actor: toAuditActor(command.actor),
			subject: { type: 'project', id: command.projectId },
			summary: `Gave a member the ${command.role} role.`,
			metadata: { userId: command.targetUserId, role: command.role },
		});
	}

	private async assertAnotherOwnerExists(
		projectId: UpsertProjectMembershipCommand['projectId'],
		userId: UpsertProjectMembershipCommand['targetUserId'],
	): Promise<void> {
		const memberships = await this.memberships.listByProjectId(projectId);
		const otherOwnerExists = memberships.some(
			(membership) => membership.userId !== userId && membership.role === 'owner',
		);
		if (!otherOwnerExists) {
			throw new ApplicationError(
				'RESOURCE_CONFLICT',
				'A project must keep at least one owner.',
			);
		}
	}
}
