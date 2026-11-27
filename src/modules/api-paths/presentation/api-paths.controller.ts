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

import { DeleteApiPathItemUseCase } from '../application/use-cases/delete-api-path-item.use-case';
import { GetApiPathItemUseCase } from '../application/use-cases/get-api-path-item.use-case';
import { ListApiPathItemsUseCase } from '../application/use-cases/list-api-path-items.use-case';
import { UpdateApiPathItemUseCase } from '../application/use-cases/update-api-path-item.use-case';
import { ApiPathItemDetailResponseDto } from './dto/api-path-item-detail-response.dto';
import { ApiPathItemListResponseDto } from './dto/api-path-item-list-response.dto';
import { ApiPathItemQueryDto } from './dto/api-path-item-query.dto';
import { ApiPathItemWriteResponseDto } from './dto/api-path-item-write-response.dto';
import { DeleteApiPathItemQueryDto } from './dto/delete-api-path-item-query.dto';
import { DeleteApiPathItemResponseDto } from './dto/delete-api-path-item-response.dto';
import { UpdateApiPathItemDto } from './dto/update-api-path-item.dto';
import {
	toApiPathItemDetailResponseDto,
	toApiPathItemListResponseDto,
	toApiPathItemWriteResponseDto,
	toDeleteApiPathItemResponseDto,
} from './mappers/api-path-item-response.mapper';

const ifMatchHeaderDescription =
	'Active API document revision ETag returned by path/document read endpoints.';

/** HTTP adapter for path-level OpenAPI metadata editing. */
@ApiTags('API Paths')
@Controller('projects/:projectId/api-document/paths')
export class ApiPathsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listPathItems: ListApiPathItemsUseCase,
		private readonly getPathItem: GetApiPathItemUseCase,
		private readonly updatePathItem: UpdateApiPathItemUseCase,
		private readonly deletePathItem: DeleteApiPathItemUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: 'List path items in the active OpenAPI document' })
	@ApiOkResponse({ type: ApiPathItemListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiPathItemListResponseDto> {
		const result = await this.listPathItems.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiPathItemListResponseDto(result);
	}

	@Get('item')
	@ApiOperation({ summary: 'Get one path item from the active OpenAPI document' })
	@ApiOkResponse({ type: ApiPathItemDetailResponseDto })
	async get(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: ApiPathItemQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiPathItemDetailResponseDto> {
		const result = await this.getPathItem.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiPathItemDetailResponseDto(result);
	}

	@Put('item')
	@ApiOperation({ summary: 'Update path-level metadata without replacing child operations' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiPathItemWriteResponseDto })
	async update(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: ApiPathItemQueryDto,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: UpdateApiPathItemDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiPathItemWriteResponseDto> {
		const result = await this.updatePathItem.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			...(body.summary === undefined ? {} : { summary: body.summary }),
			...(body.description === undefined ? {} : { description: body.description }),
			...(body.parameters === undefined ? {} : { parameters: body.parameters }),
			...(body.servers === undefined ? {} : { servers: body.servers }),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiPathItemWriteResponseDto(result);
	}

	@Delete('item')
	@ApiOperation({
		summary: 'Delete an empty path item or explicitly delete the path and its operations',
	})
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiPathItemResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: DeleteApiPathItemQueryDto,
		@Headers('if-match') ifMatch: string | undefined,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiPathItemResponseDto> {
		const result = await this.deletePathItem.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			deleteOperations: query.deleteOperations === 'true',
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiPathItemResponseDto(result);
	}
}
