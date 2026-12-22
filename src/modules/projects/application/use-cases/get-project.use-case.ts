import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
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
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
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

		const counts = await this.projectRepository.operationCounts([project.id]);

		return toProjectReadModel(project, counts.get(project.id) ?? 0);
	}
}
