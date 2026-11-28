import { Inject, Injectable } from '@nestjs/common';

import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { TeamState } from '@/modules/teams/domain/types/team-state.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { InstanceAuthorizer } from '@/shared/application/types/instance-authorizer.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { teamEtag } from '@/modules/teams/domain/team-etag';
import { Team } from '@/modules/teams/domain/team.entity';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { INSTANCE_AUTHORIZER } from '@/shared/application/tokens/instance-authorizer.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { TeamRepository } from '../types/team-repository.interface';

import { TEAM_REPOSITORY } from '../tokens/teams.tokens';

export interface SaveTeamCommand {
	readonly actor: AuthenticatedActor;
	/** Absent to create a team. */
	readonly teamId?: EntityId;
	/** The version being edited. Required with `teamId`. */
	readonly expectedEtag?: string;
	readonly name?: string;
	readonly memberIds?: readonly EntityId[];
}

/** Creates a team or changes its name and members. Only administrators manage teams. */
@Injectable()
export class SaveTeamUseCase implements UseCase<SaveTeamCommand, TeamState> {
	constructor(
		@Inject(INSTANCE_AUTHORIZER)
		private readonly instance: InstanceAuthorizer,
		@Inject(TEAM_REPOSITORY)
		private readonly teams: TeamRepository,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
	) {}

	async execute(command: SaveTeamCommand): Promise<TeamState> {
		await this.instance.requireAdmin(command.actor);

		return this.transactions.withTransaction(
			async () => {
				const team = await this.build(command);
				const sameName = await this.teams.findByName(team.name);
				if (sameName !== null && sameName.id !== team.id) {
					throw new ApplicationError(
						'RESOURCE_CONFLICT',
						'A team with this name already exists.',
					);
				}
				await this.teams.save(team);
				await this.audit.execute({
					projectId: null,
					action: command.teamId === undefined ? 'team.created' : 'team.updated',
					actor: {
						type: 'user',
						id: command.actor.userId,
						displayName: command.actor.displayName,
					},
					subject: { type: 'team', id: team.id },
					summary: `${command.teamId === undefined ? 'Created' : 'Updated'} the team ${team.name}.`,
					metadata: { memberCount: team.toState().memberIds.length },
				});
				return team.toState();
			},
			{ label: 'team.save' },
		);
	}

	private async build(command: SaveTeamCommand): Promise<Team> {
		const now = this.clock.now();
		if (command.teamId === undefined) {
			return Team.create({
				name: command.name ?? '',
				memberIds: command.memberIds ?? [],
				now,
			});
		}
		const current = await this.teams.findById(command.teamId);
		if (current === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Team was not found.');
		}
		if (teamEtag(current.toState().updatedAt) !== command.expectedEtag) {
			throw new ApplicationError(
				'PRECONDITION_FAILED',
				'The team changed since it was loaded.',
			);
		}
		return current.change(
			{
				...(command.name === undefined ? {} : { name: command.name }),
				...(command.memberIds === undefined ? {} : { memberIds: command.memberIds }),
			},
			now,
		);
	}
}
