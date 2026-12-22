import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAccessView } from '@/modules/access-control/domain/types/project-access-list.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ProjectAuthorizer } from '../types/project-authorizer.interface';
import type { ProjectGrantRepository } from '../types/project-grant-repository.interface';
import type { ProjectMembershipRepository } from '../types/project-membership-repository.interface';

import {
	PROJECT_AUTHORIZER,
	PROJECT_GRANT_REPOSITORY,
	PROJECT_MEMBERSHIP_REPOSITORY,
} from '../tokens/access-control.tokens';

export interface GetProjectAccessQuery {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
}

@Injectable()
export class GetProjectAccessUseCase implements UseCase<GetProjectAccessQuery, ProjectAccessView> {
	constructor(
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizer: ProjectAuthorizer,
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
		@Inject(PROJECT_GRANT_REPOSITORY)
		private readonly grants: ProjectGrantRepository,
	) {}

	async execute({ actor, projectId }: GetProjectAccessQuery): Promise<ProjectAccessView> {
		await this.authorizer.execute({
			projectId,
			actorUserId: actor.userId,
			permission: 'project.members.read',
		});
		const [members, grants, inherited] = await Promise.all([
			this.memberships.listByProjectId(projectId),
			this.grants.get(projectId),
			this.grants.getInheritedAccess(projectId),
		]);
		return {
			inherited,
			members: members.map((member) => ({ userId: member.userId, role: member.role })),
			...grants,
		};
	}
}
