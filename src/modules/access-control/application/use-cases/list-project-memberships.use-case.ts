import { Inject, Injectable } from '@nestjs/common';

import type { UseCase } from '@/shared/application/types/use-case.interface';
import { AuthorizeProjectActionUseCase } from './authorize-project-action.use-case';
import { toProjectMembershipReadModel } from '../project-membership.mapper';
import { PROJECT_MEMBERSHIP_REPOSITORY } from '../tokens/access-control.tokens';
import type { ListProjectMembershipsQuery } from '../types/list-project-memberships.query';
import type { ProjectMembershipReadModel } from '../types/project-membership-read-model.interface';
import type { ProjectMembershipRepository } from '../types/project-membership-repository.interface';

/**
 * Lists project members after verifying the caller can inspect membership metadata. Member listing
 * is separated from project reads because it will later include invites, teams, and ownership rules.
 */
@Injectable()
export class ListProjectMembershipsUseCase implements UseCase<
	ListProjectMembershipsQuery,
	readonly ProjectMembershipReadModel[]
> {
	constructor(
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
		private readonly authorizeProjectAction: AuthorizeProjectActionUseCase,
	) {}

	async execute(
		query: ListProjectMembershipsQuery,
	): Promise<readonly ProjectMembershipReadModel[]> {
		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actorUserId,
			permission: 'project.members.read',
		});

		const memberships = await this.memberships.listByProjectId(query.projectId);
		return memberships.map(toProjectMembershipReadModel);
	}
}
