import { Inject, Injectable } from '@nestjs/common';

import type { TeamState } from '@/modules/teams/domain/types/team-state.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import type { TeamRepository } from '../types/team-repository.interface';

import { TEAM_REPOSITORY } from '../tokens/teams.tokens';

/** Every signed-in person may see the teams, to grant them access to their projects. */
@Injectable()
export class ListTeamsUseCase implements UseCase<void, readonly TeamState[]> {
	constructor(@Inject(TEAM_REPOSITORY) private readonly teams: TeamRepository) {}

	async execute(): Promise<readonly TeamState[]> {
		return (await this.teams.list()).map((team) => team.toState());
	}
}
