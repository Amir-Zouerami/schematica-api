import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { HttpCode, Inject } from '@nestjs/common';
import {
	ApiCreatedResponse,
	ApiNoContentResponse,
	ApiOkResponse,
	ApiOperation,
	ApiTags,
} from '@nestjs/swagger';

import type { TeamState } from '@/modules/teams/domain/types/team-state.interface';
import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { DeleteTeamUseCase } from '../application/use-cases/delete-team.use-case';
import { ListTeamsUseCase } from '../application/use-cases/list-teams.use-case';
import { SaveTeamUseCase } from '../application/use-cases/save-team.use-case';
import { TeamListResponseDto, TeamResponseDto } from './dto/team-response.dto';
import { WriteTeamDto } from './dto/write-team.dto';

const toDto = ({ id, name, memberIds }: TeamState): TeamResponseDto => ({ id, name, memberIds });

@ApiTags('Teams')
@Controller()
export class TeamsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listTeams: ListTeamsUseCase,
		private readonly saveTeam: SaveTeamUseCase,
		private readonly deleteTeam: DeleteTeamUseCase,
	) {}

	@Get('teams')
	@ApiOperation({ summary: 'List teams' })
	@ApiOkResponse({ type: TeamListResponseDto })
	async list(): Promise<TeamListResponseDto> {
		this.currentActor.getRequiredActor();
		return { items: (await this.listTeams.execute()).map(toDto) };
	}

	@Post('admin/teams')
	@ApiOperation({ summary: 'Create a team' })
	@ApiCreatedResponse({ type: TeamResponseDto })
	async create(@Body() body: WriteTeamDto): Promise<TeamResponseDto> {
		return toDto(await this.saveTeam.execute(this.command(body)));
	}

	@Patch('admin/teams/:teamId')
	@ApiOperation({ summary: 'Rename a team or change its members' })
	@ApiOkResponse({ type: TeamResponseDto })
	async update(
		@Param('teamId', new ParseUUIDPipe({ version: '4' })) teamId: string,
		@Body() body: WriteTeamDto,
	): Promise<TeamResponseDto> {
		return toDto(
			await this.saveTeam.execute({ ...this.command(body), teamId: parseEntityId(teamId) }),
		);
	}

	@Delete('admin/teams/:teamId')
	@HttpCode(204)
	@ApiOperation({ summary: 'Delete a team' })
	@ApiNoContentResponse()
	async delete(
		@Param('teamId', new ParseUUIDPipe({ version: '4' })) teamId: string,
	): Promise<void> {
		await this.deleteTeam.execute({
			actor: this.currentActor.getRequiredActor(),
			teamId: parseEntityId(teamId),
		});
	}

	private command(body: WriteTeamDto) {
		return {
			actor: this.currentActor.getRequiredActor(),
			...(body.name === undefined ? {} : { name: body.name }),
			...(body.memberIds === undefined
				? {}
				: { memberIds: body.memberIds.map(parseEntityId) }),
		};
	}
}
