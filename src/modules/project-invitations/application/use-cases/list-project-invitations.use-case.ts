import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';

import type { ListProjectInvitationsQuery } from '../types/list-project-invitations.query';
import type { ProjectInvitationReadModel } from '../types/project-invitation-read-model.interface';
import type { ProjectInvitationRepository } from '../types/project-invitation-repository.interface';

import { toProjectInvitationReadModel } from '../project-invitation.mapper';
import { PROJECT_INVITATION_REPOSITORY } from '../tokens/project-invitations.tokens';

/** Lists project invitations through the same membership-read permission used by member lists. */
@Injectable()
export class ListProjectInvitationsUseCase implements UseCase<
	ListProjectInvitationsQuery,
	readonly ProjectInvitationReadModel[]
> {
	constructor(
		@Inject(PROJECT_INVITATION_REPOSITORY)
		private readonly invitations: ProjectInvitationRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
	) {}

	async execute(
		query: ListProjectInvitationsQuery,
	): Promise<readonly ProjectInvitationReadModel[]> {
		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actorUserId,
			permission: 'project.invitations.read',
		});

		const invitations = await this.invitations.listByProject(query.projectId);
		return invitations.map(toProjectInvitationReadModel);
	}
}
