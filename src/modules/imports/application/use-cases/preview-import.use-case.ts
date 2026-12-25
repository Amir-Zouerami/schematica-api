import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ImportPreviewer } from '@/modules/imports/application/types/import-previewer.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { ImportJob } from '@/modules/imports/domain/import-job.entity';
import { OpenApiImportDiffService } from '@/modules/imports/domain/services/openapi-import-diff.service';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';

import type { ImportJobRepository } from '../types/import-job-repository.interface';
import type { ImportPreviewCommand } from '../types/import-preview.command';
import type { ImportPreviewResult } from '../types/import-preview.result';
import type { ImporterRegistry } from '../types/importer-registry.interface';

import { summarizeEnvironments } from '../support/summarize-environments';
import { IMPORT_JOB_REPOSITORY, IMPORTER_REGISTRY } from '../tokens/imports.tokens';

/**
 * Runs the first import pipeline stage. It checks project membership, delegates format-specific
 * parsing to the plugin registry, stores the normalized snapshot, and returns a current-document
 * diff for UI review without mutating active project document state.
 */
@Injectable()
export class PreviewImportUseCase
	implements ImportPreviewer, UseCase<ImportPreviewCommand, ImportPreviewResult>
{
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(IMPORT_JOB_REPOSITORY)
		private readonly importJobs: ImportJobRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(IMPORTER_REGISTRY)
		private readonly importerRegistry: ImporterRegistry,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		private readonly diffService: OpenApiImportDiffService,
	) {}

	async execute(command: ImportPreviewCommand): Promise<ImportPreviewResult> {
		const project = await this.projects.findById(command.projectId);

		if (project === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');
		}

		await this.authorizeProjectAction.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'import.preview',
		});

		const importer = this.importerRegistry.getImporter(command.sourceFormat);
		const preview = await importer.preview({
			content: command.content,
			lintPolicy: project.validation.lintPolicy,
		});
		const warnings = preview.warnings.map((warning) => ({
			severity: warning.severity === 'info' ? ('info' as const) : ('warning' as const),
			category: warning.category,
			code: warning.code,
			message: warning.message,
			path: warning.path,
		}));
		const importJob = ImportJob.create({
			projectId: command.projectId,
			sourceFormat: command.sourceFormat,
			document: preview.document,
			warnings,
			environments: preview.environments ?? [],
			createdAt: this.clock.now(),
		});
		const currentDocument = await this.documents.findCurrentByProjectId(command.projectId);

		await this.importJobs.save(importJob);

		return {
			importJobId: importJob.id,
			projectId: command.projectId,
			sourceFormat: command.sourceFormat,
			document: preview.document,
			warnings,
			environments: summarizeEnvironments(preview.environments ?? []),
			diff: this.diffService.diff(
				currentDocument?.document ?? null,
				preview.document,
				currentDocument?.revision ?? null,
			),
		};
	}
}
