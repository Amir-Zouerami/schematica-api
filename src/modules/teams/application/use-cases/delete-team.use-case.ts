import { Inject, Injectable } from '@nestjs/common';

import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { InstanceAuthorizer } from '@/shared/application/types/instance-authorizer.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { ApplicationError } from '@/shared/application/application-error';
import { INSTANCE_AUTHORIZER } from '@/shared/application/tokens/instance-authorizer.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { TeamRepository } from '../types/team-repository.interface';

import { TEAM_REPOSITORY } from '../tokens/teams.tokens';

export interface DeleteTeamCommand {
	readonly actor: AuthenticatedActor;
	readonly teamId: EntityId;
}

/** Deleting a team removes its memberships and the project access it carried. */
@Injectable()
export class DeleteTeamUseCase implements UseCase<DeleteTeamCommand, void> {
	constructor(
		@Inject(INSTANCE_AUTHORIZER)
		private readonly instance: InstanceAuthorizer,
		@Inject(TEAM_REPOSITORY)
		private readonly teams: TeamRepository,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
	) {}

	async execute(command: DeleteTeamCommand): Promise<void> {
		await this.instance.requireAdmin(command.actor);

		await this.transactions.withTransaction(
			async () => {
				const team = await this.teams.findById(command.teamId);
				if (team === null) {
					throw new ApplicationError('RESOURCE_NOT_FOUND', 'Team was not found.');
				}
				await this.teams.delete(team.id);
				await this.audit.execute({
					projectId: null,
					action: 'team.deleted',
					actor: {
						type: 'user',
						id: command.actor.userId,
						displayName: command.actor.displayName,
					},
					subject: { type: 'team', id: team.id },
					summary: `Deleted the team ${team.name}.`,
				});
			},
			{ label: 'team.delete' },
		);
	}
}
