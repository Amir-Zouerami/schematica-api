import {
	Body,
	Controller,
	Delete,
	Get,
	Headers,
	HttpCode,
	HttpStatus,
	Inject,
	Param,
	ParseUUIDPipe,
	Patch,
	Post,
	Query,
} from '@nestjs/common';
import {
	ApiCreatedResponse,
	ApiNoContentResponse,
	ApiOkResponse,
	ApiOperation,
	ApiTags,
} from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { ApplicationError } from '@/shared/application/application-error';
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { CreateProjectUseCase } from '../application/use-cases/create-project.use-case';
import { DeleteProjectUseCase } from '../application/use-cases/delete-project.use-case';
import { GetProjectUseCase } from '../application/use-cases/get-project.use-case';
import { ListProjectsUseCase } from '../application/use-cases/list-projects.use-case';
import { UpdateProjectUseCase } from '../application/use-cases/update-project.use-case';
import { CreateProjectDto } from './dto/create-project.dto';
import { ListProjectsQueryDto } from './dto/list-projects-query.dto';
import { ProjectListResponseDto } from './dto/project-list-response.dto';
import { ProjectResponseDto } from './dto/project-response.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { toProjectListResponseDto, toProjectResponseDto } from './mappers/project-response.mapper';

/**
 * Project HTTP adapter. It only translates transport concerns: DTO validation, route parameters,
 * current actor extraction, and response mapping. Business orchestration stays in use-cases.
 */
@ApiTags('Projects')
@Controller('projects')
export class ProjectsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly createProject: CreateProjectUseCase,
		private readonly listProjects: ListProjectsUseCase,
		private readonly getProject: GetProjectUseCase,
		private readonly updateProject: UpdateProjectUseCase,
		private readonly deleteProject: DeleteProjectUseCase,
	) {}

	@Post()
	@ApiOperation({ summary: 'Create a project shell' })
	@ApiCreatedResponse({ type: ProjectResponseDto })
	async create(@Body() body: CreateProjectDto): Promise<ProjectResponseDto> {
		const actor = this.currentActor.getRequiredActor();
		const project = await this.createProject.execute({
			actor,
			namespaceId: parseEntityId(body.namespaceId),
			name: body.name,
			...(body.description === undefined ? {} : { description: body.description }),
			...(body.validation === undefined ? {} : { validation: body.validation }),
			...(body.links === undefined ? {} : { links: body.links }),
		});

		return toProjectResponseDto(project);
	}

	@Get()
	@ApiOperation({ summary: 'List projects visible to the current actor' })
	@ApiOkResponse({ type: ProjectListResponseDto })
	async list(@Query() query: ListProjectsQueryDto): Promise<ProjectListResponseDto> {
		const actor = this.currentActor.getRequiredActor();
		const projects = await this.listProjects.execute({
			actor,
			actorUserId: actor.userId,
			scope: query.scope,
			page: query.page,
			pageSize: query.pageSize,
		});

		return toProjectListResponseDto(projects);
	}

	@Get(':projectId')
	@ApiOperation({ summary: 'Get a project by ID' })
	@ApiOkResponse({ type: ProjectResponseDto })
	async get(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ProjectResponseDto> {
		const actor = this.currentActor.getRequiredActor();
		const project = await this.getProject.execute({
			projectId: parseEntityId(projectId),
			actorUserId: actor.userId,
		});

		return toProjectResponseDto(project);
	}

	@Patch(':projectId')
	@ApiOperation({ summary: 'Update project metadata' })
	@ApiOkResponse({ type: ProjectResponseDto })
	async update(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Body() body: UpdateProjectDto,
		@Headers('if-match') ifMatch: string | undefined,
	): Promise<ProjectResponseDto> {
		const actor = this.currentActor.getRequiredActor();
		if (ifMatch === undefined) {
			throw new ApplicationError('PRECONDITION_REQUIRED', 'If-Match is required.');
		}
		const project = await this.updateProject.execute({
			projectId: parseEntityId(projectId),
			actor,
			expectedEtag: ifMatch,
			...(body.links === undefined ? {} : { links: body.links }),
			...(body.namespaceId === undefined
				? {}
				: { namespaceId: parseEntityId(body.namespaceId) }),
			...(body.name === undefined ? {} : { name: body.name }),
			...(body.description === undefined ? {} : { description: body.description }),
			...(body.validation === undefined ? {} : { validation: body.validation }),
		});

		return toProjectResponseDto(project);
	}

	@Delete(':projectId')
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({ summary: 'Delete a project' })
	@ApiNoContentResponse()
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
	): Promise<void> {
		const actor = this.currentActor.getRequiredActor();
		if (ifMatch === undefined) {
			throw new ApplicationError('PRECONDITION_REQUIRED', 'If-Match is required.');
		}
		await this.deleteProject.execute({
			projectId: parseEntityId(projectId),
			actor,
			expectedEtag: ifMatch,
		});
	}
}
