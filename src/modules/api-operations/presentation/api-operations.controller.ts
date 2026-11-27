import type { Response } from 'express';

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
	Query,
	Res,
} from '@nestjs/common';
import {
	ApiCreatedResponse,
	ApiHeader,
	ApiOkResponse,
	ApiOperation,
	ApiTags,
} from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import {
	formatApiDocumentEtag,
	parseApiDocumentIfMatchHeader,
} from '@/modules/api-documents/application/support/api-document-etag';
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { CreateApiOperationUseCase } from '../application/use-cases/create-api-operation.use-case';
import { DeleteApiOperationUseCase } from '../application/use-cases/delete-api-operation.use-case';
import { DuplicateApiOperationUseCase } from '../application/use-cases/duplicate-api-operation.use-case';
import { GetApiOperationUseCase } from '../application/use-cases/get-api-operation.use-case';
import { ListApiOperationsUseCase } from '../application/use-cases/list-api-operations.use-case';
import { MoveApiOperationUseCase } from '../application/use-cases/move-api-operation.use-case';
import { UpdateApiOperationUseCase } from '../application/use-cases/update-api-operation.use-case';
import { ApiOperationDetailResponseDto } from './dto/api-operation-detail-response.dto';
import { ApiOperationListResponseDto } from './dto/api-operation-list-response.dto';
import { ApiOperationPathQueryDto } from './dto/api-operation-path-query.dto';
import { ApiOperationWriteResponseDto } from './dto/api-operation-write-response.dto';
import { CreateApiOperationDto } from './dto/create-api-operation.dto';
import { DeleteApiOperationResponseDto } from './dto/delete-api-operation-response.dto';
import { DuplicateApiOperationDto } from './dto/duplicate-api-operation.dto';
import { MoveApiOperationDto } from './dto/move-api-operation.dto';
import { UpdateApiOperationDto } from './dto/update-api-operation.dto';
import {
	toApiOperationDetailResponseDto,
	toApiOperationListResponseDto,
	toApiOperationWriteResponseDto,
	toDeleteApiOperationResponseDto,
} from './mappers/api-operation-response.mapper';
import { parseApiOperationMethodParam } from './support/api-operation-method-param';

/**
 * Operation editor HTTP adapter. Path is accepted as a query parameter to avoid corrupting OpenAPI
 * paths that contain slashes, route templates, and encoded Unicode segments.
 */
@ApiTags('API Operations')
@Controller('projects/:projectId/api-document/operations')
export class ApiOperationsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listOperations: ListApiOperationsUseCase,
		private readonly getOperation: GetApiOperationUseCase,
		private readonly createOperation: CreateApiOperationUseCase,
		private readonly updateOperation: UpdateApiOperationUseCase,
		private readonly duplicateOperation: DuplicateApiOperationUseCase,
		private readonly moveOperation: MoveApiOperationUseCase,
		private readonly deleteOperation: DeleteApiOperationUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: 'List operations in the active OpenAPI document' })
	@ApiOkResponse({ type: ApiOperationListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationListResponseDto> {
		const result = await this.listOperations.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationListResponseDto(result);
	}

	@Get(':method')
	@ApiOperation({ summary: 'Get one operation from the active OpenAPI document' })
	@ApiOkResponse({ type: ApiOperationDetailResponseDto })
	async get(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiOperationPathQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationDetailResponseDto> {
		const result = await this.getOperation.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationDetailResponseDto(result);
	}

	@Post()
	@ApiOperation({ summary: 'Create an operation in the active OpenAPI document' })
	@ApiHeader({ name: 'If-Match', required: true, example: 'W/"api-document-revision-1"' })
	@ApiCreatedResponse({ type: ApiOperationWriteResponseDto })
	async create(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: CreateApiOperationDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationWriteResponseDto> {
		const result = await this.createOperation.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: body.path,
			method: parseApiOperationMethodParam(body.method),
			...(body.operationId === undefined ? {} : { operationId: body.operationId }),
			...(body.summary === undefined ? {} : { summary: body.summary }),
			...(body.description === undefined ? {} : { description: body.description }),
			...(body.tags === undefined ? {} : { tags: body.tags }),
			...(body.deprecated === undefined ? {} : { deprecated: body.deprecated }),
			...(body.externalDocs === undefined ? {} : { externalDocs: body.externalDocs }),
			...(body.security === undefined ? {} : { security: body.security }),
			...(body.servers === undefined ? {} : { servers: body.servers }),
			...(body.rawOperation === undefined ? {} : { rawOperation: body.rawOperation }),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationWriteResponseDto(result);
	}

	@Put(':method')
	@ApiOperation({ summary: 'Update one operation in the active OpenAPI document' })
	@ApiHeader({ name: 'If-Match', required: true, example: 'W/"api-document-revision-1"' })
	@ApiOkResponse({ type: ApiOperationWriteResponseDto })
	async update(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiOperationPathQueryDto,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: UpdateApiOperationDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationWriteResponseDto> {
		const result = await this.updateOperation.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			...(body.operationId === undefined ? {} : { operationId: body.operationId }),
			...(body.summary === undefined ? {} : { summary: body.summary }),
			...(body.description === undefined ? {} : { description: body.description }),
			...(body.tags === undefined ? {} : { tags: body.tags }),
			...(body.deprecated === undefined ? {} : { deprecated: body.deprecated }),
			...(body.externalDocs === undefined ? {} : { externalDocs: body.externalDocs }),
			...(body.security === undefined ? {} : { security: body.security }),
			...(body.servers === undefined ? {} : { servers: body.servers }),
			...(body.rawOperation === undefined ? {} : { rawOperation: body.rawOperation }),
			...(body.location === undefined
				? {}
				: {
						location: {
							path: body.location.path,
							method: parseApiOperationMethodParam(body.location.method),
						},
					}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationWriteResponseDto(result);
	}

	@Post(':method/duplicate')
	@ApiOperation({ summary: 'Duplicate one operation to a new path or method' })
	@ApiHeader({ name: 'If-Match', required: true, example: 'W/"api-document-revision-1"' })
	@ApiCreatedResponse({ type: ApiOperationWriteResponseDto })
	async duplicate(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiOperationPathQueryDto,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: DuplicateApiOperationDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationWriteResponseDto> {
		const result = await this.duplicateOperation.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			sourcePath: query.path,
			sourceMethod: parseApiOperationMethodParam(method),
			targetPath: body.path,
			targetMethod: parseApiOperationMethodParam(body.method),
			...(body.operationId === undefined ? {} : { operationId: body.operationId }),
			...(body.summary === undefined ? {} : { summary: body.summary }),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationWriteResponseDto(result);
	}

	@Put(':method/location')
	@ApiOperation({ summary: 'Move one operation to a new path or method' })
	@ApiHeader({ name: 'If-Match', required: true, example: 'W/"api-document-revision-1"' })
	@ApiOkResponse({ type: ApiOperationWriteResponseDto })
	async move(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiOperationPathQueryDto,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: MoveApiOperationDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationWriteResponseDto> {
		const result = await this.moveOperation.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			sourcePath: query.path,
			sourceMethod: parseApiOperationMethodParam(method),
			targetPath: body.path,
			targetMethod: parseApiOperationMethodParam(body.method),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationWriteResponseDto(result);
	}

	@Delete(':method')
	@ApiOperation({ summary: 'Delete one operation from the active OpenAPI document' })
	@ApiHeader({ name: 'If-Match', required: true, example: 'W/"api-document-revision-1"' })
	@ApiOkResponse({ type: DeleteApiOperationResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiOperationPathQueryDto,
		@Headers('if-match') ifMatch: string | undefined,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiOperationResponseDto> {
		const result = await this.deleteOperation.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiOperationResponseDto(result);
	}
}
