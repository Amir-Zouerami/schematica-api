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

import { DeleteApiWebhookUseCase } from '../application/use-cases/delete-api-webhook.use-case';
import { GetApiWebhookUseCase } from '../application/use-cases/get-api-webhook.use-case';
import { ListApiWebhooksUseCase } from '../application/use-cases/list-api-webhooks.use-case';
import { UpdateApiWebhookUseCase } from '../application/use-cases/update-api-webhook.use-case';
import { ApiWebhookDetailResponseDto } from './dto/api-webhook-detail-response.dto';
import { ApiWebhookListResponseDto } from './dto/api-webhook-list-response.dto';
import { ApiWebhookQueryDto } from './dto/api-webhook-query.dto';
import { ApiWebhookWriteResponseDto } from './dto/api-webhook-write-response.dto';
import { DeleteApiWebhookQueryDto } from './dto/delete-api-webhook-query.dto';
import { DeleteApiWebhookResponseDto } from './dto/delete-api-webhook-response.dto';
import { UpdateApiWebhookDto } from './dto/update-api-webhook.dto';
import {
	toApiWebhookDetailResponseDto,
	toApiWebhookListResponseDto,
	toApiWebhookWriteResponseDto,
	toDeleteApiWebhookResponseDto,
} from './mappers/api-webhook-response.mapper';

const ifMatchHeaderDescription =
	'Active API document revision ETag returned by webhook/document read endpoints.';

/** HTTP adapter for webhook-level OpenAPI metadata editing. */
@ApiTags('API Webhooks')
@Controller('projects/:projectId/api-document/webhooks')
export class ApiWebhooksController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listWebhooks: ListApiWebhooksUseCase,
		private readonly getWebhook: GetApiWebhookUseCase,
		private readonly updateWebhook: UpdateApiWebhookUseCase,
		private readonly deleteWebhook: DeleteApiWebhookUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: 'List webhooks in the active OpenAPI document' })
	@ApiOkResponse({ type: ApiWebhookListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiWebhookListResponseDto> {
		const result = await this.listWebhooks.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiWebhookListResponseDto(result);
	}

	@Get('item')
	@ApiOperation({ summary: 'Get one webhook from the active OpenAPI document' })
	@ApiOkResponse({ type: ApiWebhookDetailResponseDto })
	async get(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: ApiWebhookQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiWebhookDetailResponseDto> {
		const result = await this.getWebhook.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			name: query.name,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiWebhookDetailResponseDto(result);
	}

	@Put('item')
	@ApiOperation({ summary: 'Update webhook-level metadata without replacing child operations' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiWebhookWriteResponseDto })
	async update(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: ApiWebhookQueryDto,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: UpdateApiWebhookDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiWebhookWriteResponseDto> {
		const result = await this.updateWebhook.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			name: query.name,
			...(body.summary === undefined ? {} : { summary: body.summary }),
			...(body.description === undefined ? {} : { description: body.description }),
			...(body.parameters === undefined ? {} : { parameters: body.parameters }),
			...(body.servers === undefined ? {} : { servers: body.servers }),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiWebhookWriteResponseDto(result);
	}

	@Delete('item')
	@ApiOperation({
		summary: 'Delete an empty webhook or explicitly delete the webhook and its operations',
	})
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiWebhookResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: DeleteApiWebhookQueryDto,
		@Headers('if-match') ifMatch: string | undefined,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiWebhookResponseDto> {
		const result = await this.deleteWebhook.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			name: query.name,
			deleteOperations: query.deleteOperations === 'true',
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiWebhookResponseDto(result);
	}
}
