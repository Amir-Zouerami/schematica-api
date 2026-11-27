import { Inject, Injectable } from '@nestjs/common';

import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import type { PaginatedResult } from '@/shared/application/types/pagination.type';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_MEMBERSHIP_REPOSITORY } from '@/modules/access-control/application/tokens/access-control.tokens';

import type { ListProjectsQuery } from '../types/list-projects.query';
import type { ProjectReadModel } from '../types/project-read-model.interface';
import type { ProjectRepository } from '../types/project-repository.interface';

import { toProjectReadModel } from '../project.mapper';
import { PROJECT_REPOSITORY } from '../types/project-repository.token';

/**
 * Lists only projects where the caller has a membership. This keeps multi-user visibility rules out
 * of controllers and prepares the future database repository for indexed membership filtering.
 */
@Injectable()
export class ListProjectsUseCase implements UseCase<
	ListProjectsQuery,
	PaginatedResult<ProjectReadModel>
> {
	constructor(
		@Inject(PROJECT_REPOSITORY) private readonly projectRepository: ProjectRepository,
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
	) {}

	async execute(query: ListProjectsQuery): Promise<PaginatedResult<ProjectReadModel>> {
		const projectIds = await this.memberships.listProjectIdsByUser(query.actorUserId);
		const projects = await this.projectRepository.listByIds(projectIds, {
			page: query.page,
			pageSize: query.pageSize,
		});

		return {
			items: projects.items.map(toProjectReadModel),
			meta: projects.meta,
		};
	}
}
