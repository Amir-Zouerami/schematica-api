import type { Response } from 'express';

import {
	Body,
	Controller,
	Get,
	Headers,
	HttpCode,
	HttpStatus,
	Inject,
	Param,
	ParseUUIDPipe,
	Post,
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

import { ApplyImportUseCase } from '../application/use-cases/apply-import.use-case';
import { GetImportDiffUseCase } from '../application/use-cases/get-import-diff.use-case';
import { GetImportJobUseCase } from '../application/use-cases/get-import-job.use-case';
import { ListImportFormatsUseCase } from '../application/use-cases/list-import-formats.use-case';
import { ListImportsUseCase } from '../application/use-cases/list-imports.use-case';
import { PreviewImportUseCase } from '../application/use-cases/preview-import.use-case';
import { ApplyImportResponseDto } from './dto/apply-import-response.dto';
import { ApplyImportDto } from './dto/apply-import.dto';
import { ImportDetailResponseDto } from './dto/import-detail-response.dto';
import { ImportDiffResponseDto } from './dto/import-diff-response.dto';
import { ImportFormatListResponseDto } from './dto/import-format-list-response.dto';
import { ImportListResponseDto } from './dto/import-list-response.dto';
import { ImportPreviewResponseDto } from './dto/import-preview-response.dto';
import { PreviewImportDto } from './dto/preview-import.dto';
import { toOpenApiImportDiffDto } from './mappers/import-diff.mapper';
import {
	toImportDetailResponseDto,
	toImportListResponseDto,
} from './mappers/import-job-response.mapper';
import {
	toApplyImportResponseDto,
	toImportPreviewResponseDto,
} from './mappers/import-response.mapper';

/**
 * Import HTTP adapter. It exposes preview, diff, merge/replace apply, and import history while the
 * application layer keeps parsing plugins, authorization, and document persistence behind ports.
 */
@ApiTags('Imports')
@Controller('projects/:projectId/imports')
export class ImportsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listImportFormats: ListImportFormatsUseCase,
		private readonly listImports: ListImportsUseCase,
		private readonly previewImport: PreviewImportUseCase,
		private readonly getImportJob: GetImportJobUseCase,
		private readonly getImportDiff: GetImportDiffUseCase,
		private readonly applyImport: ApplyImportUseCase,
	) {}

	@Get('formats')
	@ApiOperation({ summary: 'List import formats registered for this backend' })
	@ApiOkResponse({ type: ImportFormatListResponseDto })
	async formats(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ImportFormatListResponseDto> {
		const result = await this.listImportFormats.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		return { formats: result.formats };
	}

	@Get()
	@ApiOperation({ summary: 'List staged and applied imports for a project' })
	@ApiOkResponse({ type: ImportListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ImportListResponseDto> {
		const result = await this.listImports.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		return toImportListResponseDto(result);
	}

	@Post('preview')
	@ApiOperation({ summary: 'Preview an import without changing project state' })
	@ApiCreatedResponse({ type: ImportPreviewResponseDto })
	async preview(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Body() body: PreviewImportDto,
	): Promise<ImportPreviewResponseDto> {
		const result = await this.previewImport.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			sourceFormat: body.sourceFormat,
			content: body.content,
		});

		return toImportPreviewResponseDto(result);
	}

	@Get(':importJobId')
	@ApiOperation({ summary: 'Get one staged import and its normalized OpenAPI snapshot' })
	@ApiOkResponse({ type: ImportDetailResponseDto })
	async detail(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('importJobId', new ParseUUIDPipe({ version: '4' })) importJobId: string,
	): Promise<ImportDetailResponseDto> {
		const result = await this.getImportJob.execute({
			projectId: parseEntityId(projectId),
			importJobId: parseEntityId(importJobId),
			actor: this.currentActor.getRequiredActor(),
		});

		return toImportDetailResponseDto(result);
	}

	@Get(':importJobId/diff')
	@ApiOperation({ summary: 'Recompute a staged import diff against the active API document' })
	@ApiOkResponse({ type: ImportDiffResponseDto })
	async diff(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('importJobId', new ParseUUIDPipe({ version: '4' })) importJobId: string,
	): Promise<ImportDiffResponseDto> {
		const result = await this.getImportDiff.execute({
			projectId: parseEntityId(projectId),
			importJobId: parseEntityId(importJobId),
			actor: this.currentActor.getRequiredActor(),
		});

		return {
			projectId: result.projectId,
			importJobId: result.importJobId,
			diff: toOpenApiImportDiffDto(result.diff),
		};
	}

	@Post(':importJobId/apply')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Apply a previously previewed import using replace or merge mode' })
	@ApiHeader({
		name: 'If-Match',
		required: true,
		description:
			'Active API document ETag. Use W/"api-document-revision-0" when applying the first import and the diff summary currentRevision is null.',
		example: 'W/"api-document-revision-3"',
	})
	@ApiOkResponse({ type: ApplyImportResponseDto })
	async apply(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('importJobId', new ParseUUIDPipe({ version: '4' })) importJobId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: ApplyImportDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApplyImportResponseDto> {
		const result = await this.applyImport.execute({
			projectId: parseEntityId(projectId),
			importJobId: parseEntityId(importJobId),
			actor: this.currentActor.getRequiredActor(),
			mode: body.mode ?? (body.selection === undefined ? 'replace' : 'merge'),
			deleteMissing: body.deleteMissing ?? false,
			...(body.selection === undefined ? {} : { selection: body.selection }),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApplyImportResponseDto(result);
	}
}
