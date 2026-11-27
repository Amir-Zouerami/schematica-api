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

import { DeleteApiComponentSchemaPropertyUseCase } from '../application/use-cases/delete-api-component-schema-property.use-case';
import { DeleteApiComponentSchemaUseCase } from '../application/use-cases/delete-api-component-schema.use-case';
import { GetApiComponentSchemaUseCase } from '../application/use-cases/get-api-component-schema.use-case';
import { ListApiComponentSchemasUseCase } from '../application/use-cases/list-api-component-schemas.use-case';
import { UpsertApiComponentSchemaPropertyUseCase } from '../application/use-cases/upsert-api-component-schema-property.use-case';
import { UpsertApiComponentSchemaUseCase } from '../application/use-cases/upsert-api-component-schema.use-case';
import { ApiComponentSchemaListResponseDto } from './dto/api-component-schema-list-response.dto';
import { ApiComponentSchemaNameQueryDto } from './dto/api-component-schema-name-query.dto';
import { ApiComponentSchemaReadResponseDto } from './dto/api-component-schema-read-response.dto';
import { ApiComponentSchemaWriteResponseDto } from './dto/api-component-schema-write-response.dto';
import { DeleteApiComponentSchemaResponseDto } from './dto/delete-api-component-schema-response.dto';
import { UpsertApiComponentSchemaPropertyDto } from './dto/upsert-api-component-schema-property.dto';
import { UpsertApiComponentSchemaDto } from './dto/upsert-api-component-schema.dto';
import {
	toApiComponentSchemaListResponseDto,
	toApiComponentSchemaReadResponseDto,
	toApiComponentSchemaWriteResponseDto,
	toDeleteApiComponentSchemaResponseDto,
} from './mappers/api-component-schema-response.mapper';

const ifMatchHeaderDescription =
	'ETag returned by an active document or component schema read endpoint.';

/** HTTP adapter for reusable OpenAPI component schemas. */
@ApiTags('API Components')
@Controller('projects/:projectId/api-document/components/schemas')
export class ApiComponentsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listSchemas: ListApiComponentSchemasUseCase,
		private readonly getSchema: GetApiComponentSchemaUseCase,
		private readonly upsertSchema: UpsertApiComponentSchemaUseCase,
		private readonly deleteSchema: DeleteApiComponentSchemaUseCase,
		private readonly upsertProperty: UpsertApiComponentSchemaPropertyUseCase,
		private readonly deleteProperty: DeleteApiComponentSchemaPropertyUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: 'List reusable OpenAPI component schemas' })
	@ApiOkResponse({ type: ApiComponentSchemaListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiComponentSchemaListResponseDto> {
		const result = await this.listSchemas.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiComponentSchemaListResponseDto(result);
	}

	@Get('detail')
	@ApiOperation({ summary: 'Read one reusable OpenAPI component schema' })
	@ApiOkResponse({ type: ApiComponentSchemaReadResponseDto })
	async read(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: ApiComponentSchemaNameQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiComponentSchemaReadResponseDto> {
		const result = await this.getSchema.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			name: query.name,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiComponentSchemaReadResponseDto(result);
	}

	@Put()
	@ApiOperation({ summary: 'Create or replace one reusable OpenAPI component schema' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiComponentSchemaWriteResponseDto })
	async upsert(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiComponentSchemaNameQueryDto,
		@Body() body: UpsertApiComponentSchemaDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiComponentSchemaWriteResponseDto> {
		const result = await this.upsertSchema.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			name: query.name,
			...(body.type !== undefined ? { type: body.type } : {}),
			...(body.title !== undefined ? { title: body.title } : {}),
			...(body.description !== undefined ? { description: body.description } : {}),
			...(body.properties !== undefined ? { properties: body.properties } : {}),
			...(body.requiredPropertyNames !== undefined
				? { requiredPropertyNames: body.requiredPropertyNames }
				: {}),
			...(body.rawSchema !== undefined ? { rawSchema: body.rawSchema } : {}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiComponentSchemaWriteResponseDto(result);
	}

	@Put(':schemaName/properties/:propertyName')
	@ApiOperation({
		summary: 'Create or replace one property inside a reusable OpenAPI component schema',
	})
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiComponentSchemaWriteResponseDto })
	async upsertPropertyEndpoint(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('schemaName') schemaName: string,
		@Param('propertyName') propertyName: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: UpsertApiComponentSchemaPropertyDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiComponentSchemaWriteResponseDto> {
		const result = await this.upsertProperty.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			schemaName,
			propertyName,
			rawSchema: body.rawSchema,
			...(body.required !== undefined ? { required: body.required } : {}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiComponentSchemaWriteResponseDto(result);
	}

	@Delete(':schemaName/properties/:propertyName')
	@ApiOperation({ summary: 'Delete one property inside a reusable OpenAPI component schema' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiComponentSchemaWriteResponseDto })
	async deletePropertyEndpoint(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('schemaName') schemaName: string,
		@Param('propertyName') propertyName: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiComponentSchemaWriteResponseDto> {
		const result = await this.deleteProperty.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			schemaName,
			propertyName,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiComponentSchemaWriteResponseDto(result);
	}

	@Delete()
	@ApiOperation({ summary: 'Delete one reusable OpenAPI component schema' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiComponentSchemaResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiComponentSchemaNameQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiComponentSchemaResponseDto> {
		const result = await this.deleteSchema.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			name: query.name,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiComponentSchemaResponseDto(result);
	}
}
