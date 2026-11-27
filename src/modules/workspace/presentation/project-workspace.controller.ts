import { Controller, Get, Inject, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { GetProjectWorkspaceSummaryUseCase } from '../application/use-cases/get-project-workspace-summary.use-case';
import { ProjectWorkspaceSummaryResponseDto } from './dto/project-workspace-summary-response.dto';
import { toProjectWorkspaceSummaryResponseDto } from './mappers/project-workspace-response.mapper';

/** HTTP adapter for project editor/workspace hydration. */
@ApiTags('Workspace')
@Controller('projects/:projectId/workspace')
export class ProjectWorkspaceController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly getProjectWorkspaceSummary: GetProjectWorkspaceSummaryUseCase,
	) {}

	@Get('summary')
	@ApiOperation({ summary: 'Get the current actor project workspace summary' })
	@ApiOkResponse({ type: ProjectWorkspaceSummaryResponseDto })
	async summary(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ProjectWorkspaceSummaryResponseDto> {
		const result = await this.getProjectWorkspaceSummary.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		return toProjectWorkspaceSummaryResponseDto(result);
	}
}
