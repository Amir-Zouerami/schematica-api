import type { Response } from 'express';

import {
	Body,
	Controller,
	Get,
	Headers,
	Inject,
	Param,
	ParseIntPipe,
	ParseUUIDPipe,
	Post,
	Put,
	Res,
} from '@nestjs/common';
import { ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import {
	formatApiDocumentEtag,
	parseApiDocumentIfMatchHeader,
} from '../application/support/api-document-etag';
import { GetApiDocumentRevisionUseCase } from '../application/use-cases/get-api-document-revision.use-case';
import { GetApiDocumentValidationUseCase } from '../application/use-cases/get-api-document-validation.use-case';
import { GetCurrentApiDocumentUseCase } from '../application/use-cases/get-current-api-document.use-case';
import { ListApiDocumentRevisionsUseCase } from '../application/use-cases/list-api-document-revisions.use-case';
import { ListApiOperationResponsesUseCase } from '../application/use-cases/list-api-operation-responses.use-case';
import { RestoreApiDocumentRevisionUseCase } from '../application/use-cases/restore-api-document-revision.use-case';
import { UpdateCurrentApiDocumentUseCase } from '../application/use-cases/update-current-api-document.use-case';
import { ApiDocumentRevisionDetailResponseDto } from './dto/api-document-revision-detail-response.dto';
import { ApiDocumentRevisionListResponseDto } from './dto/api-document-revision-list-response.dto';
import { ApiDocumentSummaryResponseDto } from './dto/api-document-summary-response.dto';
import { ApiDocumentValidationResponseDto } from './dto/api-document-validation-response.dto';
import { ApiOperationResponsesResponseDto } from './dto/api-operation-responses-response.dto';
import { RestoreApiDocumentRevisionResponseDto } from './dto/restore-api-document-revision-response.dto';
import { UpdateApiDocumentDto } from './dto/update-api-document.dto';
import {
	toApiDocumentSummaryResponseDto,
	toApiDocumentValidationResponseDto,
	toApiOperationResponsesResponseDto,
} from './mappers/api-document-response.mapper';
import {
	toApiDocumentRevisionDetailResponseDto,
	toApiDocumentRevisionListResponseDto,
	toRestoreApiDocumentRevisionResponseDto,
} from './mappers/api-document-revision-response.mapper';

/**
 * API-document HTTP adapter. It exposes project document read, revision-history, and editor-safe
 * replacement endpoints without coupling controllers to import job internals or database adapters.
 */
@ApiTags('API Documents')
@Controller('projects/:projectId/api-document')
export class ApiDocumentsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly getCurrentDocument: GetCurrentApiDocumentUseCase,
		private readonly updateCurrentDocument: UpdateCurrentApiDocumentUseCase,
		private readonly listOperationResponses: ListApiOperationResponsesUseCase,
		private readonly listDocumentRevisions: ListApiDocumentRevisionsUseCase,
		private readonly getDocumentRevision: GetApiDocumentRevisionUseCase,
		private readonly getDocumentValidation: GetApiDocumentValidationUseCase,
		private readonly restoreDocumentRevision: RestoreApiDocumentRevisionUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: 'Get the active OpenAPI document for a project' })
	@ApiOkResponse({ type: ApiDocumentSummaryResponseDto })
	async getCurrent(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiDocumentSummaryResponseDto> {
		const document = await this.getCurrentDocument.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		response.setHeader('ETag', formatApiDocumentEtag(document.revision));
		return toApiDocumentSummaryResponseDto(document);
	}

	@Put()
	@ApiOperation({ summary: 'Replace the active OpenAPI document using optimistic concurrency' })
	@ApiHeader({
		name: 'If-Match',
		required: true,
		description: 'ETag returned by GET /api/v3/projects/{projectId}/api-document.',
		example: 'W/"api-document-revision-1"',
	})
	@ApiOkResponse({ type: ApiDocumentSummaryResponseDto })
	async updateCurrent(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: UpdateApiDocumentDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiDocumentSummaryResponseDto> {
		const document = await this.updateCurrentDocument.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			sourceFormat: body.sourceFormat,
			content: body.content,
		});
		response.setHeader('ETag', formatApiDocumentEtag(document.revision));
		return toApiDocumentSummaryResponseDto(document);
	}

	@Get('validation')
	@ApiOperation({ summary: 'Validate the active OpenAPI document with the project lint policy' })
	@ApiOkResponse({ type: ApiDocumentValidationResponseDto })
	async validation(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ApiDocumentValidationResponseDto> {
		const result = await this.getDocumentValidation.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		return toApiDocumentValidationResponseDto(result);
	}

	@Get('revisions')
	@ApiOperation({ summary: 'List active API document revisions for a project' })
	@ApiOkResponse({ type: ApiDocumentRevisionListResponseDto })
	async listRevisions(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ApiDocumentRevisionListResponseDto> {
		const result = await this.listDocumentRevisions.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		return toApiDocumentRevisionListResponseDto(result.revisions);
	}

	@Get('revisions/:revision')
	@ApiOperation({ summary: 'Get one active API document revision snapshot' })
	@ApiOkResponse({ type: ApiDocumentRevisionDetailResponseDto })
	async getRevision(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('revision', ParseIntPipe) revision: number,
	): Promise<ApiDocumentRevisionDetailResponseDto> {
		const result = await this.getDocumentRevision.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			revision,
		});
		return toApiDocumentRevisionDetailResponseDto(result);
	}

	@Post('revisions/:revision/restore')
	@ApiOperation({
		summary: 'Restore a previous API document revision into a new current revision',
	})
	@ApiHeader({ name: 'If-Match', required: true, example: 'W/"api-document-revision-3"' })
	@ApiOkResponse({ type: RestoreApiDocumentRevisionResponseDto })
	async restoreRevision(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('revision', ParseIntPipe) revision: number,
		@Headers('if-match') ifMatch: string | undefined,
		@Res({ passthrough: true }) response: Response,
	): Promise<RestoreApiDocumentRevisionResponseDto> {
		const result = await this.restoreDocumentRevision.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			targetRevision: revision,
			expectedCurrentRevision: parseApiDocumentIfMatchHeader(ifMatch),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toRestoreApiDocumentRevisionResponseDto(result, revision);
	}

	@Get('operation-responses')
	@ApiOperation({ summary: 'List operation responses and nested response examples' })
	@ApiOkResponse({ type: ApiOperationResponsesResponseDto })
	async listResponses(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ApiOperationResponsesResponseDto> {
		const result = await this.listOperationResponses.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		return toApiOperationResponsesResponseDto(result.operations);
	}
}
