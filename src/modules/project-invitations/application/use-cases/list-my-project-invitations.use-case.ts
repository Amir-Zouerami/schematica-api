import { Inject, Injectable } from '@nestjs/common';

import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { ProvenEmailAddresses } from '@/shared/application/types/proven-email-addresses.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { normalizeInvitationEmail } from '@/modules/project-invitations/domain/project-invitation.entity';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { PROVEN_EMAIL_ADDRESSES } from '@/shared/application/tokens/proven-email-addresses.token';

import type { ListMyProjectInvitationsQuery } from '../types/list-my-project-invitations.query';
import type { MyProjectInvitationReadModel } from '../types/my-project-invitation-read-model.interface';
import type { ProjectInvitationRepository } from '../types/project-invitation-repository.interface';

import { toProjectInvitationReadModel } from '../project-invitation.mapper';
import { PROJECT_INVITATION_REPOSITORY } from '../tokens/project-invitations.tokens';

/** Returns claimable invitations for the current signed-in email without requiring project membership. */
@Injectable()
export class ListMyProjectInvitationsUseCase implements UseCase<
	ListMyProjectInvitationsQuery,
	readonly MyProjectInvitationReadModel[]
> {
	constructor(
		@Inject(PROJECT_INVITATION_REPOSITORY)
		private readonly invitations: ProjectInvitationRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(PROVEN_EMAIL_ADDRESSES)
		private readonly addresses: ProvenEmailAddresses,
	) {}

	async execute(
		query: ListMyProjectInvitationsQuery,
	): Promise<readonly MyProjectInvitationReadModel[]> {
		// Nothing is shown for an address nobody has confirmed to be this person's.
		const address = await this.addresses.findProvenAddress(query.actor.userId);
		if (address === null) return [];

		const invitations = await this.invitations.listPendingByEmail(
			normalizeInvitationEmail(address),
			this.clock.now(),
		);
		const named = await Promise.all(
			invitations.map(async (invitation) => {
				const project = await this.projects.findById(invitation.projectId);
				return project === null
					? null
					: { ...toProjectInvitationReadModel(invitation), projectName: project.name };
			}),
		);
		return named.filter((invitation) => invitation !== null);
	}
}
