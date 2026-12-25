import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { GetImportJobQuery } from '../types/get-import-job.query';
import type { GetImportJobResult } from '../types/get-import-job.result';
import type { ImportJobRepository } from '../types/import-job-repository.interface';

import { summarizeEnvironments } from '../support/summarize-environments';
import { IMPORT_JOB_REPOSITORY } from '../tokens/imports.tokens';

/**
 * Reads the exact normalized import snapshot stored during preview. The frontend uses this to reopen
 * an import review screen without trusting raw external input or reparsing with changed plugins.
 */
@Injectable()
export class GetImportJobUseCase implements UseCase<GetImportJobQuery, GetImportJobResult> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(IMPORT_JOB_REPOSITORY)
		private readonly importJobs: ImportJobRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
	) {}

	async execute(query: GetImportJobQuery): Promise<GetImportJobResult> {
		const project = await this.projects.findById(query.projectId);
		if (project === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');
		}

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

		return {
			id: importJob.id,
			projectId: importJob.projectId,
			sourceFormat: importJob.sourceFormat,
			status: importJob.status,
			document: importJob.document,
			warnings: importJob.warnings,
			environments: summarizeEnvironments(importJob.environments),
			createdAt: importJob.createdAt.toISOString(),
			appliedAt: importJob.appliedAt?.toISOString() ?? null,
		};
	}
}
