import { Body, Controller, Delete, Get, Inject, Param, ParseUUIDPipe, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { DeleteProjectMembershipUseCase } from '../application/use-cases/delete-project-membership.use-case';
import { ListProjectMembershipsUseCase } from '../application/use-cases/list-project-memberships.use-case';
import { UpsertProjectMembershipUseCase } from '../application/use-cases/upsert-project-membership.use-case';
import { DeleteProjectMembershipResponseDto } from './dto/delete-project-membership-response.dto';
import { ProjectMembershipListResponseDto } from './dto/project-membership-list-response.dto';
import { ProjectMembershipResponseDto } from './dto/project-membership-response.dto';
import { UpsertProjectMembershipDto } from './dto/upsert-project-membership.dto';
import {
	toProjectMembershipListResponseDto,
	toProjectMembershipResponseDto,
} from './mappers/project-membership-response.mapper';

/** HTTP adapter for direct project memberships. */
@ApiTags('Project memberships')
@Controller('projects/:projectId/memberships')
export class ProjectMembershipsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listProjectMemberships: ListProjectMembershipsUseCase,
		private readonly upsertProjectMembership: UpsertProjectMembershipUseCase,
		private readonly deleteProjectMembership: DeleteProjectMembershipUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: 'List project memberships' })
	@ApiOkResponse({ type: ProjectMembershipListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ProjectMembershipListResponseDto> {
		const actor = this.currentActor.getRequiredActor();
		const memberships = await this.listProjectMemberships.execute({
			projectId: parseEntityId(projectId),
			actorUserId: actor.userId,
		});

		return toProjectMembershipListResponseDto(memberships);
	}

	@Put(':userId')
	@ApiOperation({ summary: 'Create or change a project membership' })
	@ApiOkResponse({ type: ProjectMembershipResponseDto })
	async upsert(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('userId', new ParseUUIDPipe({ version: '4' })) userId: string,
		@Body() body: UpsertProjectMembershipDto,
	): Promise<ProjectMembershipResponseDto> {
		const actor = this.currentActor.getRequiredActor();
		const membership = await this.upsertProjectMembership.execute({
			projectId: parseEntityId(projectId),
			actorUserId: actor.userId,
			targetUserId: parseEntityId(userId),
			role: body.role,
		});

		return toProjectMembershipResponseDto(membership);
	}

	@Delete(':userId')
	@ApiOperation({ summary: 'Remove a project membership' })
	@ApiOkResponse({ type: DeleteProjectMembershipResponseDto })
	async remove(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('userId', new ParseUUIDPipe({ version: '4' })) userId: string,
	): Promise<DeleteProjectMembershipResponseDto> {
		const actor = this.currentActor.getRequiredActor();
		await this.deleteProjectMembership.execute({
			projectId: parseEntityId(projectId),
			actorUserId: actor.userId,
			targetUserId: parseEntityId(userId),
		});

		return { deleted: true };
	}
}
