import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { OpenApiImportDiffService } from '@/modules/imports/domain/services/openapi-import-diff.service';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { GetImportDiffQuery } from '../types/get-import-diff.query';
import type { ImportDiffResult } from '../types/import-diff.result';
import type { ImportJobRepository } from '../types/import-job-repository.interface';

import { IMPORT_JOB_REPOSITORY } from '../tokens/imports.tokens';

/** Recomputes a staged import diff against the current active API document. */
@Injectable()
export class GetImportDiffUseCase implements UseCase<GetImportDiffQuery, ImportDiffResult> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(IMPORT_JOB_REPOSITORY)
		private readonly importJobs: ImportJobRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		private readonly diffService: OpenApiImportDiffService,
	) {}

	async execute(query: GetImportDiffQuery): Promise<ImportDiffResult> {
		const project = await this.projects.findById(query.projectId);
		if (project === null)
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');

		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'import.preview',
		});

		const importJob = await this.importJobs.findById(query.importJobId);
		if (importJob === null || importJob.projectId !== query.projectId) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Import job was not found for this project.',
			);
		}

		const currentDocument = await this.documents.findCurrentByProjectId(query.projectId);
		return {
			projectId: query.projectId,
			importJobId: importJob.id,
			diff: this.diffService.diff(
				currentDocument?.document ?? null,
				importJob.document,
				currentDocument?.revision ?? null,
			),
		};
	}
}
