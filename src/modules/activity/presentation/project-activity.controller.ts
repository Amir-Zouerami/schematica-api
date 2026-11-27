import { Controller, Get, Inject, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { GetOperationAuthorshipUseCase } from '../application/use-cases/get-operation-authorship.use-case';
import { ListProjectActivityUseCase } from '../application/use-cases/list-project-activity.use-case';
import { ListProjectActivityQueryDto } from './dto/list-project-activity-query.dto';
import {
	OperationAuthorshipQueryDto,
	OperationAuthorshipResponseDto,
} from './dto/operation-authorship.dto';
import { ProjectActivityListResponseDto } from './dto/project-activity-list-response.dto';
import { toProjectActivityListResponseDto } from './mappers/project-activity-response.mapper';

/** HTTP adapter for project dashboard/editor activity timeline. */
@ApiTags('Project Activity')
@Controller('projects/:projectId/activity')
export class ProjectActivityController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listProjectActivity: ListProjectActivityUseCase,
		private readonly getAuthorship: GetOperationAuthorshipUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: 'List project activity feed items' })
	@ApiOkResponse({ type: ProjectActivityListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: ListProjectActivityQueryDto,
	): Promise<ProjectActivityListResponseDto> {
		const result = await this.listProjectActivity.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			page: query.page,
			pageSize: query.pageSize,
		});

		return toProjectActivityListResponseDto(result);
	}

	@Get('authorship')
	@ApiOperation({ summary: 'Who created a request and who changed it last' })
	@ApiOkResponse({ type: OperationAuthorshipResponseDto })
	async authorship(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: OperationAuthorshipQueryDto,
	): Promise<OperationAuthorshipResponseDto> {
		const { createdBy, updatedBy } = await this.getAuthorship.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			method: query.method,
			path: query.path,
		});

		return {
			createdBy: createdBy === null ? null : { ...createdBy, at: createdBy.at.toISOString() },
			updatedBy: updatedBy === null ? null : { ...updatedBy, at: updatedBy.at.toISOString() },
		};
	}
}
