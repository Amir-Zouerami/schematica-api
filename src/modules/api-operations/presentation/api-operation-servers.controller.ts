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

import { DeleteApiOperationServerUseCase } from '../application/use-cases/delete-api-operation-server.use-case';
import { GetApiOperationServerUseCase } from '../application/use-cases/get-api-operation-server.use-case';
import { ListApiOperationServersUseCase } from '../application/use-cases/list-api-operation-servers.use-case';
import { UpsertApiOperationServerUseCase } from '../application/use-cases/upsert-api-operation-server.use-case';
import { ApiOperationPathQueryDto } from './dto/api-operation-path-query.dto';
import { ApiOperationServerListResponseDto } from './dto/api-operation-server-list-response.dto';
import { ApiOperationServerQueryDto } from './dto/api-operation-server-query.dto';
import { ApiOperationServerReadResponseDto } from './dto/api-operation-server-read-response.dto';
import { ApiOperationServerWriteResponseDto } from './dto/api-operation-server-write-response.dto';
import { DeleteApiOperationServerResponseDto } from './dto/delete-api-operation-server-response.dto';
import { UpsertApiOperationServerDto } from './dto/upsert-api-operation-server.dto';
import {
	toApiOperationServerListResponseDto,
	toApiOperationServerReadResponseDto,
	toApiOperationServerWriteResponseDto,
	toDeleteApiOperationServerResponseDto,
} from './mappers/api-operation-server-response.mapper';
import { parseApiOperationMethodParam } from './support/api-operation-method-param';

const ifMatchHeaderDescription = 'ETag returned by an active document or operation read endpoint.';

/** HTTP adapter for operation-level Server Objects. */
@ApiTags('API Operations')
@Controller('projects/:projectId/api-document/operations')
export class ApiOperationServersController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listServers: ListApiOperationServersUseCase,
		private readonly getServer: GetApiOperationServerUseCase,
		private readonly upsertServer: UpsertApiOperationServerUseCase,
		private readonly deleteServer: DeleteApiOperationServerUseCase,
	) {}

	@Get(':method/servers')
	@ApiOperation({ summary: 'List operation-level OpenAPI servers' })
	@ApiOkResponse({ type: ApiOperationServerListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiOperationPathQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationServerListResponseDto> {
		const result = await this.listServers.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationServerListResponseDto(result);
	}

	@Get(':method/servers/item')
	@ApiOperation({ summary: 'Read one operation-level OpenAPI server' })
	@ApiOkResponse({ type: ApiOperationServerReadResponseDto })
	async get(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiOperationServerQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationServerReadResponseDto> {
		const result = await this.getServer.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			url: query.url,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationServerReadResponseDto(result);
	}

	@Put(':method/servers/item')
	@ApiOperation({ summary: 'Create or replace one operation-level OpenAPI server' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiOperationServerWriteResponseDto })
	async upsert(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiOperationServerQueryDto,
		@Body() body: UpsertApiOperationServerDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationServerWriteResponseDto> {
		const result = await this.upsertServer.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			url: query.url,
			...(body.description !== undefined ? { description: body.description } : {}),
			...(body.variables !== undefined ? { variables: body.variables } : {}),
			...(body.rawServer !== undefined ? { rawServer: body.rawServer } : {}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationServerWriteResponseDto(result);
	}

	@Delete(':method/servers/item')
	@ApiOperation({ summary: 'Delete one operation-level OpenAPI server' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiOperationServerResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiOperationServerQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiOperationServerResponseDto> {
		const result = await this.deleteServer.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			url: query.url,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiOperationServerResponseDto(result);
	}
}
