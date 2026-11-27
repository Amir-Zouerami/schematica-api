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
	Put,
	Query,
	Res,
} from '@nestjs/common';
import { ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import {
	formatApiDocumentEtag,
	parseApiDocumentIfMatchHeader,
} from '@/modules/api-documents/application/support/api-document-etag';
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { DeleteApiOperationCallbackUseCase } from '../application/use-cases/delete-api-operation-callback.use-case';
import { GetApiOperationCallbackUseCase } from '../application/use-cases/get-api-operation-callback.use-case';
import { ListApiOperationCallbacksUseCase } from '../application/use-cases/list-api-operation-callbacks.use-case';
import { UpsertApiOperationCallbackUseCase } from '../application/use-cases/upsert-api-operation-callback.use-case';
import { ApiOperationCallbackListResponseDto } from './dto/api-operation-callback-list-response.dto';
import { ApiOperationCallbackQueryDto } from './dto/api-operation-callback-query.dto';
import { ApiOperationCallbackReadResponseDto } from './dto/api-operation-callback-read-response.dto';
import { ApiOperationCallbackWriteResponseDto } from './dto/api-operation-callback-write-response.dto';
import { ApiOperationPathQueryDto } from './dto/api-operation-path-query.dto';
import { DeleteApiOperationCallbackResponseDto } from './dto/delete-api-operation-callback-response.dto';
import { UpsertApiOperationCallbackDto } from './dto/upsert-api-operation-callback.dto';
import {
	toApiOperationCallbackListResponseDto,
	toApiOperationCallbackReadResponseDto,
	toApiOperationCallbackWriteResponseDto,
	toDeleteApiOperationCallbackResponseDto,
} from './mappers/api-operation-callback-response.mapper';
import { parseApiOperationMethodParam } from './support/api-operation-method-param';

const ifMatchHeaderDescription = 'ETag returned by an active document or operation read endpoint.';

/** HTTP adapter for operation-level Callback Objects. */
@ApiTags('API Operations')
@Controller('projects/:projectId/api-document/operations')
export class ApiOperationCallbacksController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listCallbacks: ListApiOperationCallbacksUseCase,
		private readonly getCallback: GetApiOperationCallbackUseCase,
		private readonly upsertCallback: UpsertApiOperationCallbackUseCase,
		private readonly deleteCallback: DeleteApiOperationCallbackUseCase,
	) {}

	@Get(':method/callbacks')
	@ApiOperation({ summary: 'List operation-level OpenAPI callbacks' })
	@ApiOkResponse({ type: ApiOperationCallbackListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiOperationPathQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationCallbackListResponseDto> {
		const result = await this.listCallbacks.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationCallbackListResponseDto(result);
	}

	@Get(':method/callbacks/item')
	@ApiOperation({ summary: 'Read one operation-level OpenAPI callback' })
	@ApiOkResponse({ type: ApiOperationCallbackReadResponseDto })
	async get(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiOperationCallbackQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationCallbackReadResponseDto> {
		const result = await this.getCallback.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			name: query.name,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationCallbackReadResponseDto(result);
	}

	@Put(':method/callbacks/item')
	@ApiOperation({ summary: 'Create or replace one operation-level OpenAPI callback' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiOperationCallbackWriteResponseDto })
	async upsert(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiOperationCallbackQueryDto,
		@Body() body: UpsertApiOperationCallbackDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationCallbackWriteResponseDto> {
		const result = await this.upsertCallback.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			name: query.name,
			rawCallback: body.rawCallback,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationCallbackWriteResponseDto(result);
	}

	@Delete(':method/callbacks/item')
	@ApiOperation({ summary: 'Delete one operation-level OpenAPI callback' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiOperationCallbackResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiOperationCallbackQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiOperationCallbackResponseDto> {
		const result = await this.deleteCallback.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			name: query.name,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiOperationCallbackResponseDto(result);
	}
}
