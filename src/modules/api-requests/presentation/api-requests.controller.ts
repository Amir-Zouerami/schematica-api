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
import { parseApiOperationMethodParam } from '@/modules/api-operations/presentation/support/api-operation-method-param';
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { DeleteApiParameterContentUseCase } from '../application/use-cases/delete-api-parameter-content.use-case';
import { DeleteApiParameterExampleUseCase } from '../application/use-cases/delete-api-parameter-example.use-case';
import { DeleteApiParameterUseCase } from '../application/use-cases/delete-api-parameter.use-case';
import { DeleteApiRequestBodyContentUseCase } from '../application/use-cases/delete-api-request-body-content.use-case';
import { DeleteApiRequestBodyExampleUseCase } from '../application/use-cases/delete-api-request-body-example.use-case';
import { DeleteApiRequestBodyUseCase } from '../application/use-cases/delete-api-request-body.use-case';
import { DeleteApiRequestEncodingUseCase } from '../application/use-cases/delete-api-request-encoding.use-case';
import { GetApiParameterContentUseCase } from '../application/use-cases/get-api-parameter-content.use-case';
import { GetApiParameterExampleUseCase } from '../application/use-cases/get-api-parameter-example.use-case';
import { GetApiRequestEncodingUseCase } from '../application/use-cases/get-api-request-encoding.use-case';
import { GetApiRequestUseCase } from '../application/use-cases/get-api-request.use-case';
import { ListApiParameterContentUseCase } from '../application/use-cases/list-api-parameter-content.use-case';
import { ListApiParameterExamplesUseCase } from '../application/use-cases/list-api-parameter-examples.use-case';
import { ListApiRequestEncodingsUseCase } from '../application/use-cases/list-api-request-encodings.use-case';
import { UpsertApiParameterContentUseCase } from '../application/use-cases/upsert-api-parameter-content.use-case';
import { UpsertApiParameterExampleUseCase } from '../application/use-cases/upsert-api-parameter-example.use-case';
import { UpsertApiParameterUseCase } from '../application/use-cases/upsert-api-parameter.use-case';
import { UpsertApiRequestBodyContentUseCase } from '../application/use-cases/upsert-api-request-body-content.use-case';
import { UpsertApiRequestBodyExampleUseCase } from '../application/use-cases/upsert-api-request-body-example.use-case';
import { UpsertApiRequestBodyUseCase } from '../application/use-cases/upsert-api-request-body.use-case';
import { UpsertApiRequestEncodingUseCase } from '../application/use-cases/upsert-api-request-encoding.use-case';
import { ApiParameterChildQueryDto } from './dto/api-parameter-child-query.dto';
import { ApiParameterContentListResponseDto } from './dto/api-parameter-content-list-response.dto';
import { ApiParameterContentQueryDto } from './dto/api-parameter-content-query.dto';
import { ApiParameterContentReadResponseDto } from './dto/api-parameter-content-read-response.dto';
import { ApiParameterContentWriteResponseDto } from './dto/api-parameter-content-write-response.dto';
import { ApiParameterExampleListResponseDto } from './dto/api-parameter-example-list-response.dto';
import { ApiParameterExampleQueryDto } from './dto/api-parameter-example-query.dto';
import { ApiParameterExampleReadResponseDto } from './dto/api-parameter-example-read-response.dto';
import { ApiParameterExampleWriteResponseDto } from './dto/api-parameter-example-write-response.dto';
import { ApiRequestEncodingListResponseDto } from './dto/api-request-encoding-list-response.dto';
import { ApiRequestEncodingQueryDto } from './dto/api-request-encoding-query.dto';
import { ApiRequestEncodingReadResponseDto } from './dto/api-request-encoding-read-response.dto';
import { ApiRequestEncodingWriteResponseDto } from './dto/api-request-encoding-write-response.dto';
import { ApiRequestExampleWriteResponseDto } from './dto/api-request-example-write-response.dto';
import { ApiRequestPathQueryDto } from './dto/api-request-path-query.dto';
import { ApiRequestReadResponseDto } from './dto/api-request-read-response.dto';
import { ApiRequestWriteResponseDto } from './dto/api-request-write-response.dto';
import { DeleteApiParameterContentResponseDto } from './dto/delete-api-parameter-content-response.dto';
import { DeleteApiParameterExampleResponseDto } from './dto/delete-api-parameter-example-response.dto';
import { DeleteApiParameterQueryDto } from './dto/delete-api-parameter-query.dto';
import { DeleteApiRequestBodyContentQueryDto } from './dto/delete-api-request-body-content-query.dto';
import { DeleteApiRequestBodyExampleQueryDto } from './dto/delete-api-request-body-example-query.dto';
import { DeleteApiRequestBodyExampleResponseDto } from './dto/delete-api-request-body-example-response.dto';
import { DeleteApiRequestEncodingResponseDto } from './dto/delete-api-request-encoding-response.dto';
import { DeleteApiRequestPartResponseDto } from './dto/delete-api-request-part-response.dto';
import { UpsertApiParameterContentDto } from './dto/upsert-api-parameter-content.dto';
import { UpsertApiParameterExampleDto } from './dto/upsert-api-parameter-example.dto';
import { UpsertApiParameterDto } from './dto/upsert-api-parameter.dto';
import { UpsertApiRequestBodyContentDto } from './dto/upsert-api-request-body-content.dto';
import { UpsertApiRequestBodyExampleDto } from './dto/upsert-api-request-body-example.dto';
import { UpsertApiRequestBodyDto } from './dto/upsert-api-request-body.dto';
import { UpsertApiRequestEncodingDto } from './dto/upsert-api-request-encoding.dto';
import {
	toApiParameterContentListResponseDto,
	toApiParameterContentReadResponseDto,
	toApiParameterContentWriteResponseDto,
	toApiParameterExampleListResponseDto,
	toApiParameterExampleReadResponseDto,
	toApiParameterExampleWriteResponseDto,
	toApiRequestEncodingListResponseDto,
	toApiRequestEncodingReadResponseDto,
	toApiRequestEncodingWriteResponseDto,
	toApiRequestExampleWriteResponseDto,
	toApiRequestReadResponseDto,
	toApiRequestWriteResponseDto,
	toDeleteApiParameterContentResponseDto,
	toDeleteApiParameterExampleResponseDto,
	toDeleteApiRequestBodyExampleResponseDto,
	toDeleteApiRequestEncodingResponseDto,
	toDeleteApiRequestPartResponseDto,
} from './mappers/api-request-response.mapper';

const ifMatchHeaderDescription = 'ETag returned by an active document or operation read endpoint.';

/** HTTP controller for request-side operation metadata: parameters and request bodies. */
@ApiTags('API Requests')
@Controller('projects/:projectId/api-document/operation-request')
export class ApiRequestsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly getRequest: GetApiRequestUseCase,
		private readonly upsertParameter: UpsertApiParameterUseCase,
		private readonly deleteParameter: DeleteApiParameterUseCase,
		private readonly listParameterExamples: ListApiParameterExamplesUseCase,
		private readonly getParameterExample: GetApiParameterExampleUseCase,
		private readonly upsertParameterExample: UpsertApiParameterExampleUseCase,
		private readonly deleteParameterExample: DeleteApiParameterExampleUseCase,
		private readonly listParameterContent: ListApiParameterContentUseCase,
		private readonly getParameterContent: GetApiParameterContentUseCase,
		private readonly upsertParameterContent: UpsertApiParameterContentUseCase,
		private readonly deleteParameterContent: DeleteApiParameterContentUseCase,
		private readonly upsertRequestBody: UpsertApiRequestBodyUseCase,
		private readonly deleteRequestBody: DeleteApiRequestBodyUseCase,
		private readonly upsertRequestBodyContent: UpsertApiRequestBodyContentUseCase,
		private readonly deleteRequestBodyContent: DeleteApiRequestBodyContentUseCase,
		private readonly listRequestEncodings: ListApiRequestEncodingsUseCase,
		private readonly getRequestEncoding: GetApiRequestEncodingUseCase,
		private readonly upsertRequestEncoding: UpsertApiRequestEncodingUseCase,
		private readonly deleteRequestEncoding: DeleteApiRequestEncodingUseCase,
		private readonly upsertRequestBodyExample: UpsertApiRequestBodyExampleUseCase,
		private readonly deleteRequestBodyExample: DeleteApiRequestBodyExampleUseCase,
	) {}

	@Get(':method')
	@ApiOperation({ summary: 'Read request-side metadata for one API operation' })
	@ApiOkResponse({ type: ApiRequestReadResponseDto })
	async read(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiRequestPathQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiRequestReadResponseDto> {
		const result = await this.getRequest.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiRequestReadResponseDto(result);
	}

	@Put(':method/parameters')
	@ApiOperation({ summary: 'Create or replace one operation parameter' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiRequestWriteResponseDto })
	async upsertOperationParameter(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiRequestPathQueryDto,
		@Body() body: UpsertApiParameterDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiRequestWriteResponseDto> {
		const result = await this.upsertParameter.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			name: body.name,
			location: body.location,
			...(body.required !== undefined ? { required: body.required } : {}),
			...(body.description !== undefined ? { description: body.description } : {}),
			...(body.schema !== undefined ? { schema: body.schema } : {}),
			...(body.rawParameter !== undefined ? { rawParameter: body.rawParameter } : {}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiRequestWriteResponseDto(result);
	}

	@Delete(':method/parameters')
	@ApiOperation({ summary: 'Delete one operation parameter' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiRequestPartResponseDto })
	async deleteOperationParameter(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: DeleteApiParameterQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiRequestPartResponseDto> {
		const result = await this.deleteParameter.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			name: query.name,
			location: query.location,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiRequestPartResponseDto(result);
	}

	@Get(':method/parameters/examples')
	@ApiOperation({ summary: 'List named examples under one operation parameter' })
	@ApiOkResponse({ type: ApiParameterExampleListResponseDto })
	async listOperationParameterExamples(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiParameterChildQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiParameterExampleListResponseDto> {
		const result = await this.listParameterExamples.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			parameterName: query.parameterName,
			location: query.location,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiParameterExampleListResponseDto(result);
	}

	@Get(':method/parameters/examples/item')
	@ApiOperation({ summary: 'Read one named example under one operation parameter' })
	@ApiOkResponse({ type: ApiParameterExampleReadResponseDto })
	async readOperationParameterExample(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiParameterExampleQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiParameterExampleReadResponseDto> {
		const result = await this.getParameterExample.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			parameterName: query.parameterName,
			location: query.location,
			name: query.name,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiParameterExampleReadResponseDto(result);
	}

	@Put(':method/parameters/examples/item')
	@ApiOperation({ summary: 'Create or replace one named example under one operation parameter' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiParameterExampleWriteResponseDto })
	async upsertOperationParameterExample(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiParameterExampleQueryDto,
		@Body() body: UpsertApiParameterExampleDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiParameterExampleWriteResponseDto> {
		const result = await this.upsertParameterExample.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			parameterName: query.parameterName,
			location: query.location,
			name: query.name,
			...(body.summary !== undefined ? { summary: body.summary } : {}),
			...(body.description !== undefined ? { description: body.description } : {}),
			...(body.value !== undefined ? { value: body.value } : {}),
			...(body.externalValue !== undefined ? { externalValue: body.externalValue } : {}),
			...(body.rawExample !== undefined ? { rawExample: body.rawExample } : {}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiParameterExampleWriteResponseDto(result);
	}

	@Delete(':method/parameters/examples/item')
	@ApiOperation({ summary: 'Delete one named example under one operation parameter' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiParameterExampleResponseDto })
	async deleteOperationParameterExample(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiParameterExampleQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiParameterExampleResponseDto> {
		const result = await this.deleteParameterExample.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			parameterName: query.parameterName,
			location: query.location,
			name: query.name,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiParameterExampleResponseDto(result);
	}

	@Get(':method/parameters/content')
	@ApiOperation({ summary: 'List content media types under one operation parameter' })
	@ApiOkResponse({ type: ApiParameterContentListResponseDto })
	async listOperationParameterContent(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiParameterChildQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiParameterContentListResponseDto> {
		const result = await this.listParameterContent.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			parameterName: query.parameterName,
			location: query.location,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiParameterContentListResponseDto(result);
	}

	@Get(':method/parameters/content/item')
	@ApiOperation({ summary: 'Read one content media type under one operation parameter' })
	@ApiOkResponse({ type: ApiParameterContentReadResponseDto })
	async readOperationParameterContent(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiParameterContentQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiParameterContentReadResponseDto> {
		const result = await this.getParameterContent.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			parameterName: query.parameterName,
			location: query.location,
			mediaType: query.mediaType,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiParameterContentReadResponseDto(result);
	}

	@Put(':method/parameters/content/item')
	@ApiOperation({
		summary: 'Create or replace one content media type under one operation parameter',
	})
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiParameterContentWriteResponseDto })
	async upsertOperationParameterContent(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiParameterContentQueryDto,
		@Body() body: UpsertApiParameterContentDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiParameterContentWriteResponseDto> {
		const result = await this.upsertParameterContent.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			parameterName: query.parameterName,
			location: query.location,
			mediaType: query.mediaType,
			...(body.schema !== undefined ? { schema: body.schema } : {}),
			...(body.example !== undefined ? { example: body.example } : {}),
			...(body.rawMediaType !== undefined ? { rawMediaType: body.rawMediaType } : {}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiParameterContentWriteResponseDto(result);
	}

	@Delete(':method/parameters/content/item')
	@ApiOperation({ summary: 'Delete one content media type under one operation parameter' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiParameterContentResponseDto })
	async deleteOperationParameterContent(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiParameterContentQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiParameterContentResponseDto> {
		const result = await this.deleteParameterContent.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			parameterName: query.parameterName,
			location: query.location,
			mediaType: query.mediaType,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiParameterContentResponseDto(result);
	}

	@Put(':method/request-body')
	@ApiOperation({ summary: 'Create or replace an operation request body' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiRequestWriteResponseDto })
	async upsertOperationRequestBody(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiRequestPathQueryDto,
		@Body() body: UpsertApiRequestBodyDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiRequestWriteResponseDto> {
		const result = await this.upsertRequestBody.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			...(body.required !== undefined ? { required: body.required } : {}),
			...(body.description !== undefined ? { description: body.description } : {}),
			...(body.mediaType !== undefined ? { mediaType: body.mediaType } : {}),
			...(body.schema !== undefined ? { schema: body.schema } : {}),
			...(body.example !== undefined ? { example: body.example } : {}),
			...(body.rawRequestBody !== undefined ? { rawRequestBody: body.rawRequestBody } : {}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiRequestWriteResponseDto(result);
	}

	@Put(':method/request-body/content')
	@ApiOperation({ summary: 'Create or replace one request body content media type' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiRequestWriteResponseDto })
	async upsertOperationRequestBodyContent(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiRequestPathQueryDto,
		@Body() body: UpsertApiRequestBodyContentDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiRequestWriteResponseDto> {
		const result = await this.upsertRequestBodyContent.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			mediaType: body.mediaType,
			...(body.schema !== undefined ? { schema: body.schema } : {}),
			...(body.example !== undefined ? { example: body.example } : {}),
			...(body.rawMediaType !== undefined ? { rawMediaType: body.rawMediaType } : {}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiRequestWriteResponseDto(result);
	}

	@Delete(':method/request-body/content')
	@ApiOperation({ summary: 'Delete one request body content media type' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiRequestWriteResponseDto })
	async deleteOperationRequestBodyContent(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: DeleteApiRequestBodyContentQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiRequestWriteResponseDto> {
		const result = await this.deleteRequestBodyContent.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			mediaType: query.mediaType,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiRequestWriteResponseDto(result);
	}

	@Get(':method/request-body/content/encoding')
	@ApiOperation({ summary: 'List request body encoding objects for one media type' })
	@ApiOkResponse({ type: ApiRequestEncodingListResponseDto })
	async listOperationRequestBodyEncodings(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiRequestEncodingQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiRequestEncodingListResponseDto> {
		const result = await this.listRequestEncodings.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			mediaType: query.mediaType,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiRequestEncodingListResponseDto(result);
	}

	@Get(':method/request-body/content/encoding/:propertyName')
	@ApiOperation({ summary: 'Read one request body encoding object' })
	@ApiOkResponse({ type: ApiRequestEncodingReadResponseDto })
	async readOperationRequestBodyEncoding(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Param('propertyName') propertyName: string,
		@Query() query: ApiRequestEncodingQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiRequestEncodingReadResponseDto> {
		const result = await this.getRequestEncoding.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			mediaType: query.mediaType,
			propertyName,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiRequestEncodingReadResponseDto(result);
	}

	@Put(':method/request-body/content/encoding/:propertyName')
	@ApiOperation({ summary: 'Create or replace one request body encoding object' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiRequestEncodingWriteResponseDto })
	async upsertOperationRequestBodyEncoding(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Param('propertyName') propertyName: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiRequestEncodingQueryDto,
		@Body() body: UpsertApiRequestEncodingDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiRequestEncodingWriteResponseDto> {
		const result = await this.upsertRequestEncoding.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			mediaType: query.mediaType,
			propertyName,
			rawEncoding: body.rawEncoding,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiRequestEncodingWriteResponseDto(result);
	}

	@Delete(':method/request-body/content/encoding/:propertyName')
	@ApiOperation({ summary: 'Delete one request body encoding object' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiRequestEncodingResponseDto })
	async deleteOperationRequestBodyEncoding(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Param('propertyName') propertyName: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiRequestEncodingQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiRequestEncodingResponseDto> {
		const result = await this.deleteRequestEncoding.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			mediaType: query.mediaType,
			propertyName,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiRequestEncodingResponseDto(result);
	}

	@Put(':method/request-body/examples')
	@ApiOperation({ summary: 'Create or replace a named request body example' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiRequestExampleWriteResponseDto })
	async upsertOperationRequestBodyExample(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiRequestPathQueryDto,
		@Body() body: UpsertApiRequestBodyExampleDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiRequestExampleWriteResponseDto> {
		const result = await this.upsertRequestBodyExample.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			mediaType: body.mediaType,
			name: body.name,
			...(body.summary !== undefined ? { summary: body.summary } : {}),
			...(body.description !== undefined ? { description: body.description } : {}),
			...(body.value !== undefined ? { value: body.value } : {}),
			...(body.externalValue !== undefined ? { externalValue: body.externalValue } : {}),
			...(body.rawExample !== undefined ? { rawExample: body.rawExample } : {}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiRequestExampleWriteResponseDto(result);
	}

	@Delete(':method/request-body/examples')
	@ApiOperation({ summary: 'Delete a named request body example' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiRequestBodyExampleResponseDto })
	async deleteOperationRequestBodyExample(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: DeleteApiRequestBodyExampleQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiRequestBodyExampleResponseDto> {
		const result = await this.deleteRequestBodyExample.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			mediaType: query.mediaType,
			name: query.name,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiRequestBodyExampleResponseDto(result);
	}

	@Delete(':method/request-body')
	@ApiOperation({ summary: 'Delete an operation request body' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiRequestPartResponseDto })
	async deleteOperationRequestBody(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiRequestPathQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiRequestPartResponseDto> {
		const result = await this.deleteRequestBody.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiRequestPartResponseDto(result);
	}
}
