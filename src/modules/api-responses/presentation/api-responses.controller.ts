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
import { ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import {
	formatApiDocumentEtag,
	parseApiDocumentIfMatchHeader,
} from '@/modules/api-documents/application/support/api-document-etag';
import { parseApiOperationMethodParam } from '@/modules/api-operations/presentation/support/api-operation-method-param';
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { CreateApiResponseUseCase } from '../application/use-cases/create-api-response.use-case';
import { DeleteApiResponseContentUseCase } from '../application/use-cases/delete-api-response-content.use-case';
import { DeleteApiResponseExampleUseCase } from '../application/use-cases/delete-api-response-example.use-case';
import { DeleteApiResponseObjectUseCase } from '../application/use-cases/delete-api-response-object.use-case';
import { DeleteApiResponseUseCase } from '../application/use-cases/delete-api-response.use-case';
import { GetApiResponseObjectUseCase } from '../application/use-cases/get-api-response-object.use-case';
import { ListApiResponseObjectsUseCase } from '../application/use-cases/list-api-response-objects.use-case';
import { ListApiResponsesUseCase } from '../application/use-cases/list-api-responses.use-case';
import { UpdateApiResponseUseCase } from '../application/use-cases/update-api-response.use-case';
import { UpsertApiResponseContentUseCase } from '../application/use-cases/upsert-api-response-content.use-case';
import { UpsertApiResponseExampleUseCase } from '../application/use-cases/upsert-api-response-example.use-case';
import { UpsertApiResponseObjectUseCase } from '../application/use-cases/upsert-api-response-object.use-case';
import { ApiResponseExampleWriteResponseDto } from './dto/api-response-example-write-response.dto';
import { ApiResponseListResponseDto } from './dto/api-response-list-response.dto';
import { ApiResponseObjectListResponseDto } from './dto/api-response-object-list-response.dto';
import { ApiResponseObjectReadResponseDto } from './dto/api-response-object-read-response.dto';
import { ApiResponseObjectWriteResponseDto } from './dto/api-response-object-write-response.dto';
import { ApiResponsePathQueryDto } from './dto/api-response-path-query.dto';
import { ApiResponseWriteResponseDto } from './dto/api-response-write-response.dto';
import { CreateApiResponseDto } from './dto/create-api-response.dto';
import { DeleteApiResponseContentQueryDto } from './dto/delete-api-response-content-query.dto';
import { DeleteApiResponseExampleQueryDto } from './dto/delete-api-response-example-query.dto';
import { DeleteApiResponseExampleResponseDto } from './dto/delete-api-response-example-response.dto';
import { DeleteApiResponseObjectResponseDto } from './dto/delete-api-response-object-response.dto';
import { DeleteApiResponseResponseDto } from './dto/delete-api-response-response.dto';
import { UpdateApiResponseDto } from './dto/update-api-response.dto';
import { UpsertApiResponseContentDto } from './dto/upsert-api-response-content.dto';
import { UpsertApiResponseExampleDto } from './dto/upsert-api-response-example.dto';
import { UpsertApiResponseObjectDto } from './dto/upsert-api-response-object.dto';
import {
	toApiResponseExampleWriteResponseDto,
	toApiResponseListResponseDto,
	toApiResponseObjectListResponseDto,
	toApiResponseObjectReadResponseDto,
	toApiResponseObjectWriteResponseDto,
	toApiResponseWriteResponseDto,
	toDeleteApiResponseExampleResponseDto,
	toDeleteApiResponseObjectResponseDto,
	toDeleteApiResponseResponseDto,
} from './mappers/api-response-response.mapper';
import { parseApiResponseObjectKindParam } from './support/api-response-object-kind-param';

const ifMatchHeaderDescription =
	'ETag returned by an active document, operation, or response read endpoint.';

/** HTTP controller for operation responses and nested named examples. */
@ApiTags('API Responses')
@Controller('projects/:projectId/api-document/operation-responses')
export class ApiResponsesController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listResponses: ListApiResponsesUseCase,
		private readonly createResponse: CreateApiResponseUseCase,
		private readonly updateResponse: UpdateApiResponseUseCase,
		private readonly deleteResponse: DeleteApiResponseUseCase,
		private readonly upsertContent: UpsertApiResponseContentUseCase,
		private readonly deleteContent: DeleteApiResponseContentUseCase,
		private readonly upsertExample: UpsertApiResponseExampleUseCase,
		private readonly deleteExample: DeleteApiResponseExampleUseCase,
		private readonly listResponseObjects: ListApiResponseObjectsUseCase,
		private readonly getResponseObject: GetApiResponseObjectUseCase,
		private readonly upsertResponseObject: UpsertApiResponseObjectUseCase,
		private readonly deleteResponseObject: DeleteApiResponseObjectUseCase,
	) {}

	@Get(':method')
	@ApiOperation({ summary: 'List responses for one API operation' })
	@ApiOkResponse({ type: ApiResponseListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiResponsePathQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiResponseListResponseDto> {
		const result = await this.listResponses.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiResponseListResponseDto(result);
	}

	@Post(':method')
	@ApiOperation({ summary: 'Create a response under one API operation' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiResponseWriteResponseDto })
	async create(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiResponsePathQueryDto,
		@Body() body: CreateApiResponseDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiResponseWriteResponseDto> {
		const result = await this.createResponse.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			statusCode: body.statusCode,
			...(body.description !== undefined ? { description: body.description } : {}),
			...(body.rawResponse !== undefined ? { rawResponse: body.rawResponse } : {}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiResponseWriteResponseDto(result);
	}

	@Put(':method/:statusCode')
	@ApiOperation({ summary: 'Update a response under one API operation' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiResponseWriteResponseDto })
	async update(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Param('statusCode') statusCode: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiResponsePathQueryDto,
		@Body() body: UpdateApiResponseDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiResponseWriteResponseDto> {
		const result = await this.updateResponse.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			statusCode,
			...(body.description !== undefined ? { description: body.description } : {}),
			...(body.rawResponse !== undefined ? { rawResponse: body.rawResponse } : {}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiResponseWriteResponseDto(result);
	}

	@Delete(':method/:statusCode')
	@ApiOperation({ summary: 'Delete a response under one API operation' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiResponseResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Param('statusCode') statusCode: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiResponsePathQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiResponseResponseDto> {
		const result = await this.deleteResponse.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			statusCode,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiResponseResponseDto(result);
	}

	@Put(':method/:statusCode/content')
	@ApiOperation({ summary: 'Create or replace one response content media type' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiResponseWriteResponseDto })
	async upsertContentMediaType(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Param('statusCode') statusCode: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiResponsePathQueryDto,
		@Body() body: UpsertApiResponseContentDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiResponseWriteResponseDto> {
		const result = await this.upsertContent.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			statusCode,
			mediaType: body.mediaType,
			...(body.schema !== undefined ? { schema: body.schema } : {}),
			...(body.example !== undefined ? { example: body.example } : {}),
			...(body.rawMediaType !== undefined ? { rawMediaType: body.rawMediaType } : {}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiResponseWriteResponseDto(result);
	}

	@Delete(':method/:statusCode/content')
	@ApiOperation({ summary: 'Delete one response content media type' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiResponseWriteResponseDto })
	async deleteContentMediaType(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Param('statusCode') statusCode: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: DeleteApiResponseContentQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiResponseWriteResponseDto> {
		const result = await this.deleteContent.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			statusCode,
			mediaType: query.mediaType,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiResponseWriteResponseDto(result);
	}

	@Put(':method/:statusCode/examples')
	@ApiOperation({ summary: 'Create or replace a named response example' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiResponseExampleWriteResponseDto })
	async upsertNamedExample(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Param('statusCode') statusCode: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiResponsePathQueryDto,
		@Body() body: UpsertApiResponseExampleDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiResponseExampleWriteResponseDto> {
		const result = await this.upsertExample.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			statusCode,
			mediaType: body.mediaType,
			name: body.name,
			...(body.summary !== undefined ? { summary: body.summary } : {}),
			...(body.description !== undefined ? { description: body.description } : {}),
			...(body.value !== undefined ? { value: body.value } : {}),
			...(body.externalValue !== undefined ? { externalValue: body.externalValue } : {}),
			...(body.rawExample !== undefined ? { rawExample: body.rawExample } : {}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiResponseExampleWriteResponseDto(result);
	}

	@Delete(':method/:statusCode/examples')
	@ApiOperation({ summary: 'Delete a named response example' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiResponseExampleResponseDto })
	async deleteNamedExample(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Param('statusCode') statusCode: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: DeleteApiResponseExampleQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiResponseExampleResponseDto> {
		const result = await this.deleteExample.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			statusCode,
			mediaType: query.mediaType,
			name: query.name,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiResponseExampleResponseDto(result);
	}

	@Get(':method/:statusCode/:objectKind')
	@ApiOperation({ summary: 'List response headers or links for one operation response' })
	@ApiOkResponse({ type: ApiResponseObjectListResponseDto })
	async listNestedObjects(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Param('statusCode') statusCode: string,
		@Param('objectKind') objectKind: string,
		@Query() query: ApiResponsePathQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiResponseObjectListResponseDto> {
		const result = await this.listResponseObjects.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			statusCode,
			kind: parseApiResponseObjectKindParam(objectKind),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiResponseObjectListResponseDto(result);
	}

	@Get(':method/:statusCode/:objectKind/:objectName')
	@ApiOperation({ summary: 'Read one response header or link object' })
	@ApiOkResponse({ type: ApiResponseObjectReadResponseDto })
	async readNestedObject(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Param('statusCode') statusCode: string,
		@Param('objectKind') objectKind: string,
		@Param('objectName') objectName: string,
		@Query() query: ApiResponsePathQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiResponseObjectReadResponseDto> {
		const result = await this.getResponseObject.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			statusCode,
			kind: parseApiResponseObjectKindParam(objectKind),
			name: objectName,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiResponseObjectReadResponseDto(result);
	}

	@Put(':method/:statusCode/:objectKind/:objectName')
	@ApiOperation({ summary: 'Create or replace one response header or link object' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiResponseObjectWriteResponseDto })
	async upsertNestedObject(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Param('statusCode') statusCode: string,
		@Param('objectKind') objectKind: string,
		@Param('objectName') objectName: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiResponsePathQueryDto,
		@Body() body: UpsertApiResponseObjectDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiResponseObjectWriteResponseDto> {
		const result = await this.upsertResponseObject.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			statusCode,
			kind: parseApiResponseObjectKindParam(objectKind),
			name: objectName,
			rawObject: body.rawObject,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiResponseObjectWriteResponseDto(result);
	}

	@Delete(':method/:statusCode/:objectKind/:objectName')
	@ApiOperation({ summary: 'Delete one response header or link object' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiResponseObjectResponseDto })
	async deleteNestedObject(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Param('statusCode') statusCode: string,
		@Param('objectKind') objectKind: string,
		@Param('objectName') objectName: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiResponsePathQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiResponseObjectResponseDto> {
		const result = await this.deleteResponseObject.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			statusCode,
			kind: parseApiResponseObjectKindParam(objectKind),
			name: objectName,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiResponseObjectResponseDto(result);
	}
}
