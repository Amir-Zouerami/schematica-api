import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { ExportJobRepository } from '../types/export-job-repository.interface';
import type { ListExportsQuery } from '../types/list-exports.query';
import type { ListExportsResult } from '../types/list-exports.result';

import { EXPORT_JOB_REPOSITORY } from '../tokens/exports.tokens';

/** Lists completed export jobs so the frontend can render download history without re-exporting. */
@Injectable()
export class ListExportsUseCase implements UseCase<ListExportsQuery, ListExportsResult> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(EXPORT_JOB_REPOSITORY)
		private readonly exportJobs: ExportJobRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
	) {}

	async execute(query: ListExportsQuery): Promise<ListExportsResult> {
		const project = await this.projects.findById(query.projectId);
		if (project === null)
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');

		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'export.read',
		});

		return { exports: await this.exportJobs.listSummariesByProjectId(query.projectId) };
	}
}
