import {
	Body,
	Controller,
	Delete,
	Get,
	Headers,
	Inject,
	Param,
	ParseUUIDPipe,
	Post,
	Put,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { ApplicationError } from '@/shared/application/application-error';
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import type { ApiEnvironmentVariableDto } from './dto/api-environment-variable.dto';

import { CreateApiEnvironmentUseCase } from '../application/use-cases/create-api-environment.use-case';
import { DeleteApiEnvironmentUseCase } from '../application/use-cases/delete-api-environment.use-case';
import { GetApiEnvironmentUseCase } from '../application/use-cases/get-api-environment.use-case';
import { ListApiEnvironmentsUseCase } from '../application/use-cases/list-api-environments.use-case';
import { UpdateApiEnvironmentUseCase } from '../application/use-cases/update-api-environment.use-case';
import { ApiEnvironmentListResponseDto } from './dto/api-environment-list-response.dto';
import { ApiEnvironmentResponseDto } from './dto/api-environment-response.dto';
import { DeleteApiEnvironmentResponseDto } from './dto/delete-api-environment-response.dto';
import { WriteApiEnvironmentDto } from './dto/write-api-environment.dto';
import {
	toApiEnvironmentListResponseDto,
	toApiEnvironmentResponseDto,
	toDeleteApiEnvironmentResponseDto,
} from './mappers/api-environment-response.mapper';

/** HTTP adapter for project-scoped API environments. */
@ApiTags('API environments')
@Controller('projects/:projectId/environments')
export class ApiEnvironmentsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listApiEnvironments: ListApiEnvironmentsUseCase,
		private readonly getApiEnvironment: GetApiEnvironmentUseCase,
		private readonly createApiEnvironment: CreateApiEnvironmentUseCase,
		private readonly updateApiEnvironment: UpdateApiEnvironmentUseCase,
		private readonly deleteApiEnvironment: DeleteApiEnvironmentUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: 'List project API environments' })
	@ApiOkResponse({ type: ApiEnvironmentListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ApiEnvironmentListResponseDto> {
		const result = await this.listApiEnvironments.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
		});
		return toApiEnvironmentListResponseDto(result);
	}

	@Get(':environmentId')
	@ApiOperation({ summary: 'Read one project API environment' })
	@ApiOkResponse({ type: ApiEnvironmentResponseDto })
	async get(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('environmentId', new ParseUUIDPipe({ version: '4' })) environmentId: string,
	): Promise<ApiEnvironmentResponseDto> {
		const result = await this.getApiEnvironment.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			environmentId: parseEntityId(environmentId),
		});
		return toApiEnvironmentResponseDto(result);
	}

	@Get(':environmentId/variables/:key')
	@ApiOperation({ summary: 'Reveal one variable value, secret or not' })
	async reveal(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('environmentId', new ParseUUIDPipe({ version: '4' })) environmentId: string,
		@Param('key') key: string,
	): Promise<{ value: string }> {
		const { environment } = await this.getApiEnvironment.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			environmentId: parseEntityId(environmentId),
		});
		const variable = environment.variables.find((candidate) => candidate.key === key);
		if (variable === undefined) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Variable was not found.');
		}
		return { value: variable.value };
	}

	@Post()
	@ApiOperation({ summary: 'Create a project API environment' })
	@ApiCreatedResponse({ type: ApiEnvironmentResponseDto })
	async create(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Body() body: WriteApiEnvironmentDto,
	): Promise<ApiEnvironmentResponseDto> {
		const result = await this.createApiEnvironment.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			name: body.name,
			...(body.description === undefined ? {} : { description: body.description }),
			...(body.variables === undefined ? {} : { variables: mapVariables(body.variables) }),
		});
		return toApiEnvironmentResponseDto(result);
	}

	@Put(':environmentId')
	@ApiOperation({ summary: 'Replace a project API environment' })
	@ApiOkResponse({ type: ApiEnvironmentResponseDto })
	async update(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('environmentId', new ParseUUIDPipe({ version: '4' })) environmentId: string,
		@Body() body: WriteApiEnvironmentDto,
		@Headers('if-match') ifMatch: string | undefined,
	): Promise<ApiEnvironmentResponseDto> {
		if (ifMatch === undefined) {
			throw new ApplicationError('PRECONDITION_REQUIRED', 'If-Match is required.');
		}
		const result = await this.updateApiEnvironment.execute({
			expectedEtag: ifMatch,
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			environmentId: parseEntityId(environmentId),
			name: body.name,
			...(body.description === undefined ? {} : { description: body.description }),
			...(body.variables === undefined ? {} : { variables: mapVariables(body.variables) }),
		});
		return toApiEnvironmentResponseDto(result);
	}

	@Delete(':environmentId')
	@ApiOperation({ summary: 'Delete a project API environment' })
	@ApiOkResponse({ type: DeleteApiEnvironmentResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('environmentId', new ParseUUIDPipe({ version: '4' })) environmentId: string,
		@Headers('if-match') ifMatch: string | undefined,
	): Promise<DeleteApiEnvironmentResponseDto> {
		if (ifMatch === undefined) {
			throw new ApplicationError('PRECONDITION_REQUIRED', 'If-Match is required.');
		}
		const result = await this.deleteApiEnvironment.execute({
			expectedEtag: ifMatch,
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			environmentId: parseEntityId(environmentId),
		});
		return toDeleteApiEnvironmentResponseDto(result);
	}
}

function mapVariables(variables: readonly ApiEnvironmentVariableDto[]) {
	return variables.map((variable) => ({
		key: variable.key,
		...(variable.value === undefined ? {} : { value: variable.value }),
		enabled: variable.enabled,
		secret: variable.secret,
		description: variable.description ?? null,
	}));
}
