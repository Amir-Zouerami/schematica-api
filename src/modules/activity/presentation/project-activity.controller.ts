import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentActorService } from '@/platform/identity/current-actor.service';
import { parseEntityId } from '@/shared/domain/entity-id';

import { ListProjectActivityUseCase } from '../application/use-cases/list-project-activity.use-case';
import { ListProjectActivityQueryDto } from './dto/list-project-activity-query.dto';
import { ProjectActivityListResponseDto } from './dto/project-activity-list-response.dto';
import { toProjectActivityListResponseDto } from './mappers/project-activity-response.mapper';

/** HTTP adapter for project dashboard/editor activity timeline. */
@ApiTags('Project Activity')
@Controller('projects/:projectId/activity')
export class ProjectActivityController {
	constructor(
		private readonly currentActor: CurrentActorService,
		private readonly listProjectActivity: ListProjectActivityUseCase,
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
}
