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

import { DeleteApiComponentObjectUseCase } from '../application/use-cases/delete-api-component-object.use-case';
import { GetApiComponentObjectUseCase } from '../application/use-cases/get-api-component-object.use-case';
import { ListApiComponentObjectsUseCase } from '../application/use-cases/list-api-component-objects.use-case';
import { UpsertApiComponentObjectUseCase } from '../application/use-cases/upsert-api-component-object.use-case';
import { ApiComponentObjectKindParamDto } from './dto/api-component-object-kind-param.dto';
import { ApiComponentObjectListResponseDto } from './dto/api-component-object-list-response.dto';
import { ApiComponentObjectReadResponseDto } from './dto/api-component-object-read-response.dto';
import { ApiComponentObjectWriteResponseDto } from './dto/api-component-object-write-response.dto';
import { DeleteApiComponentObjectResponseDto } from './dto/delete-api-component-object-response.dto';
import { UpsertApiComponentObjectDto } from './dto/upsert-api-component-object.dto';
import {
	toApiComponentObjectListResponseDto,
	toApiComponentObjectReadResponseDto,
	toApiComponentObjectWriteResponseDto,
	toDeleteApiComponentObjectResponseDto,
} from './mappers/api-component-object-response.mapper';

const ifMatchHeaderDescription =
	'ETag returned by an active document or reusable component object read endpoint.';

/** HTTP adapter for reusable OpenAPI components: parameters, headers, request bodies, responses. */
@ApiTags('API Components')
@Controller('projects/:projectId/api-document/components/reusable/:componentKind')
export class ApiComponentObjectsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listComponents: ListApiComponentObjectsUseCase,
		private readonly getComponent: GetApiComponentObjectUseCase,
		private readonly upsertComponent: UpsertApiComponentObjectUseCase,
		private readonly deleteComponent: DeleteApiComponentObjectUseCase,
	) {}

	@Get()
	@ApiOperation({
		summary: 'List reusable OpenAPI parameters, headers, request bodies, or responses',
	})
	@ApiOkResponse({ type: ApiComponentObjectListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param() params: ApiComponentObjectKindParamDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiComponentObjectListResponseDto> {
		const result = await this.listComponents.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			kind: params.componentKind,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiComponentObjectListResponseDto(result);
	}

	@Get(':componentName')
	@ApiOperation({
		summary: 'Read one reusable OpenAPI parameter, header, request body, or response',
	})
	@ApiOkResponse({ type: ApiComponentObjectReadResponseDto })
	async read(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param() params: ApiComponentObjectKindParamDto,
		@Param('componentName') componentName: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiComponentObjectReadResponseDto> {
		const result = await this.getComponent.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			kind: params.componentKind,
			name: componentName,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiComponentObjectReadResponseDto(result);
	}

	@Put(':componentName')
	@ApiOperation({
		summary:
			'Create or replace one reusable OpenAPI parameter, header, request body, or response',
	})
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiComponentObjectWriteResponseDto })
	async upsert(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param() params: ApiComponentObjectKindParamDto,
		@Param('componentName') componentName: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: UpsertApiComponentObjectDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiComponentObjectWriteResponseDto> {
		const result = await this.upsertComponent.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			kind: params.componentKind,
			name: componentName,
			rawComponent: body.rawComponent,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiComponentObjectWriteResponseDto(result);
	}

	@Delete(':componentName')
	@ApiOperation({
		summary: 'Delete one reusable OpenAPI parameter, header, request body, or response',
	})
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiComponentObjectResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param() params: ApiComponentObjectKindParamDto,
		@Param('componentName') componentName: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiComponentObjectResponseDto> {
		const result = await this.deleteComponent.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			kind: params.componentKind,
			name: componentName,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiComponentObjectResponseDto(result);
	}
}
