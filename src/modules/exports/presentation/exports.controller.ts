import { Body, Controller, Get, Inject, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { ExportProjectApiDocumentUseCase } from '../application/use-cases/export-project-api-document.use-case';
import { GetExportArtifactUseCase } from '../application/use-cases/get-export-artifact.use-case';
import { ListExportFormatsUseCase } from '../application/use-cases/list-export-formats.use-case';
import { ListExportsUseCase } from '../application/use-cases/list-exports.use-case';
import { ExportApiDocumentResponseDto } from './dto/export-api-document-response.dto';
import { ExportApiDocumentDto } from './dto/export-api-document.dto';
import { ExportArtifactResponseDto } from './dto/export-artifact-response.dto';
import { ExportFormatListResponseDto } from './dto/export-format-list-response.dto';
import { ExportListResponseDto } from './dto/export-list-response.dto';
import {
	toExportArtifactResponseDto,
	toExportListResponseDto,
} from './mappers/export-job-response.mapper';
import { toExportApiDocumentResponseDto } from './mappers/export-response.mapper';

/**
 * Export HTTP adapter. It only translates route parameters and option DTOs; exporter choice,
 * authorization, document lookup, and option defaults stay inside the application use-case.
 */
@ApiTags('Exports')
@Controller('projects/:projectId/exports')
export class ExportsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listExportFormats: ListExportFormatsUseCase,
		private readonly listExports: ListExportsUseCase,
		private readonly getExportArtifact: GetExportArtifactUseCase,
		private readonly exportProjectApiDocument: ExportProjectApiDocumentUseCase,
	) {}

	@Get('formats')
	@ApiOperation({ summary: 'List export formats registered for this backend' })
	@ApiOkResponse({ type: ExportFormatListResponseDto })
	async formats(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ExportFormatListResponseDto> {
		const result = await this.listExportFormats.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		return { formats: result.formats };
	}

	@Get()
	@ApiOperation({ summary: 'List completed exports for a project' })
	@ApiOkResponse({ type: ExportListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ExportListResponseDto> {
		const result = await this.listExports.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		return toExportListResponseDto(result);
	}

	@Get(':exportJobId')
	@ApiOperation({ summary: 'Read a previously generated export artifact' })
	@ApiOkResponse({ type: ExportArtifactResponseDto })
	async artifact(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('exportJobId', new ParseUUIDPipe({ version: '4' })) exportJobId: string,
	): Promise<ExportArtifactResponseDto> {
		const result = await this.getExportArtifact.execute({
			projectId: parseEntityId(projectId),
			exportJobId: parseEntityId(exportJobId),
			actor: this.currentActor.getRequiredActor(),
		});
		return toExportArtifactResponseDto(result);
	}

	@Post()
	@ApiOperation({ summary: 'Export the current project API document' })
	@ApiCreatedResponse({ type: ExportApiDocumentResponseDto })
	async exportDocument(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Body() body: ExportApiDocumentDto,
	): Promise<ExportApiDocumentResponseDto> {
		const result = await this.exportProjectApiDocument.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			format: body.format,
			...(body.includeResponseExamples === undefined
				? {}
				: { includeResponseExamples: body.includeResponseExamples }),
			...(body.includeSchemas === undefined ? {} : { includeSchemas: body.includeSchemas }),
			...(body.includeEnvironment === undefined
				? {}
				: { includeEnvironment: body.includeEnvironment }),
			...(body.includeSecretEnvironmentValues === undefined
				? {}
				: { includeSecretEnvironmentValues: body.includeSecretEnvironmentValues }),
			...(body.grouping === undefined ? {} : { grouping: body.grouping }),
			...(body.baseUrl === undefined ? {} : { baseUrl: body.baseUrl }),
			...(body.selectedOperations === undefined
				? {}
				: {
						selectedOperations: body.selectedOperations.map((operation) => ({
							path: operation.path,
							method: operation.method,
						})),
					}),
			...(body.environmentId === undefined
				? {}
				: { environmentId: parseEntityId(body.environmentId) }),
		});

		return toExportApiDocumentResponseDto(result);
	}
}
