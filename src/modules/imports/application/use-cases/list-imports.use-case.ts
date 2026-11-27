import { Inject, Injectable } from '@nestjs/common';

import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { ImportJobRepository } from '../types/import-job-repository.interface';
import type { ListImportsQuery } from '../types/list-imports.query';
import type { ListImportsResult } from '../types/list-imports.result';

import { IMPORT_JOB_REPOSITORY } from '../tokens/imports.tokens';

/** Lists import jobs for one project after project-scoped read authorization. */
@Injectable()
export class ListImportsUseCase implements UseCase<ListImportsQuery, ListImportsResult> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(IMPORT_JOB_REPOSITORY)
		private readonly importJobs: ImportJobRepository,
		private readonly authorizeProjectAction: AuthorizeProjectActionUseCase,
	) {}

	async execute(query: ListImportsQuery): Promise<ListImportsResult> {
		const project = await this.projects.findById(query.projectId);
		if (project === null)
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');

		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'import.preview',
		});

		const imports = await this.importJobs.listByProjectId(query.projectId);
		return {
			imports: imports.map((importJob) => ({
				id: importJob.id,
				projectId: importJob.projectId,
				sourceFormat: importJob.sourceFormat,
				status: importJob.status,
				document: importJob.document,
				warningCount: importJob.warnings.length,
				createdAt: importJob.createdAt.toISOString(),
				appliedAt: importJob.appliedAt?.toISOString() ?? null,
			})),
		};
	}
}
