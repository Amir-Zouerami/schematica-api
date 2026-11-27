import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { ExportArtifactDownloadResult } from '../types/export-artifact-download.result';
import type { ExportJobRepository } from '../types/export-job-repository.interface';
import type { GetExportArtifactQuery } from '../types/get-export-artifact.query';

import { toExportJobSummary } from '../support/export-job-summary.mapper';
import { EXPORT_JOB_REPOSITORY } from '../tokens/exports.tokens';

/** Returns a previously generated artifact after project-scoped read authorization. */
@Injectable()
export class GetExportArtifactUseCase implements UseCase<
	GetExportArtifactQuery,
	ExportArtifactDownloadResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(EXPORT_JOB_REPOSITORY)
		private readonly exportJobs: ExportJobRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
	) {}

	async execute(query: GetExportArtifactQuery): Promise<ExportArtifactDownloadResult> {
		const project = await this.projects.findById(query.projectId);
		if (project === null)
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');

		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'export.read',
		});

		const exportJob = await this.exportJobs.findById(query.exportJobId);
		if (exportJob === null || exportJob.projectId !== query.projectId) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Export artifact was not found.');
		}
		// Downloading must not reveal what the person could not have exported themselves.
		if (exportJob.artifact.metadata.containsEnvironment === true) {
			await this.authorizeProjectAction.execute({
				projectId: query.projectId,
				actorUserId: query.actor.userId,
				permission: 'environment.read',
			});
		}

		return {
			job: toExportJobSummary(exportJob),
			artifact: exportJob.artifact,
		};
	}
}
