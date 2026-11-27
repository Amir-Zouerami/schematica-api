import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';

import type { ListProjectMembershipsQuery } from '../types/list-project-memberships.query';
import type { MemberDirectory } from '../types/member-directory.interface';
import type { ProjectMemberReadModel } from '../types/project-member-read-model.interface';
import type { ProjectMembershipRepository } from '../types/project-membership-repository.interface';

import { toProjectMembershipReadModel } from '../project-membership.mapper';
import { MEMBER_DIRECTORY, PROJECT_MEMBERSHIP_REPOSITORY } from '../tokens/access-control.tokens';

/**
 * Lists project members after verifying the caller can inspect membership metadata. Member listing
 * is separated from project reads because it will later include invites, teams, and ownership rules.
 */
@Injectable()
export class ListProjectMembershipsUseCase implements UseCase<
	ListProjectMembershipsQuery,
	readonly ProjectMemberReadModel[]
> {
	constructor(
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		@Inject(MEMBER_DIRECTORY)
		private readonly directory: MemberDirectory,
	) {}

	async execute(query: ListProjectMembershipsQuery): Promise<readonly ProjectMemberReadModel[]> {
		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actorUserId,
			permission: 'project.members.read',
		});

		const memberships = await this.memberships.listByProjectId(query.projectId);
		const profiles = await this.directory.findProfiles(
			memberships.map((membership) => membership.userId),
		);
		return memberships.map((membership) => {
			const profile = profiles.get(membership.userId);
			return {
				...toProjectMembershipReadModel(membership),
				displayName: profile?.displayName ?? null,
				email: profile?.email ?? null,
			};
		});
	}
}
