import { Inject, Injectable } from '@nestjs/common';

import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { ApplicationError } from '@/shared/application/application-error';

import type { GetProjectQuery } from '../types/get-project.query';
import type { ProjectReadModel } from '../types/project-read-model.interface';
import type { ProjectRepository } from '../types/project-repository.interface';

import { toProjectReadModel } from '../project.mapper';
import { PROJECT_REPOSITORY } from '../types/project-repository.token';

/**
 * Reads project metadata after confirming the caller is a project member. Authorization happens in
 * the use-case so future REST and WebSocket adapters share the same rule.
 */
@Injectable()
export class GetProjectUseCase implements UseCase<GetProjectQuery, ProjectReadModel> {
	constructor(
		@Inject(PROJECT_REPOSITORY) private readonly projectRepository: ProjectRepository,
		private readonly authorizeProjectAction: AuthorizeProjectActionUseCase,
	) {}

	async execute(query: GetProjectQuery): Promise<ProjectReadModel> {
		const project = await this.projectRepository.findById(query.projectId);
		if (project === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');
		}

		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actorUserId,
			permission: 'project.read',
		});

		return toProjectReadModel(project);
	}
}
