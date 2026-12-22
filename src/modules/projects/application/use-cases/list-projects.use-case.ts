import { Inject, Injectable } from '@nestjs/common';

import type { ProjectRoleResolver } from '@/modules/access-control/application/types/project-role-resolver.interface';
import type { InstanceAuthorizer } from '@/shared/application/types/instance-authorizer.interface';
import type { PaginatedResult } from '@/shared/application/types/pagination.type';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_ROLE_RESOLVER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { ApplicationError } from '@/shared/application/application-error';
import { INSTANCE_AUTHORIZER } from '@/shared/application/tokens/instance-authorizer.token';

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
		@Inject(PROJECT_ROLE_RESOLVER)
		private readonly roles: ProjectRoleResolver,
		@Inject(INSTANCE_AUTHORIZER)
		private readonly instance: InstanceAuthorizer,
	) {}

	async execute(query: ListProjectsQuery): Promise<PaginatedResult<ProjectReadModel>> {
		const page = { page: query.page, pageSize: query.pageSize };
		const projectIds =
			query.scope === 'all' ? null : await this.roles.listProjectIds(query.actorUserId);
		if (projectIds === null) {
			if (query.actor === undefined) {
				throw new ApplicationError(
					'FORBIDDEN',
					'Instance administrator access is required.',
				);
			}
			await this.instance.requireAdmin(query.actor);
		}
		const projects =
			projectIds === null
				? await this.projectRepository.list(page)
				: await this.projectRepository.listByIds(projectIds, page);

		const counts = await this.projectRepository.operationCounts(
			projects.items.map((project) => project.id),
		);

		return {
			items: projects.items.map((project) =>
				toProjectReadModel(project, counts.get(project.id) ?? 0),
			),
			meta: projects.meta,
		};
	}
}
