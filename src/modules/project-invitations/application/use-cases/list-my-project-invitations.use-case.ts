import { Inject, Injectable } from '@nestjs/common';

import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';
import { normalizeInvitationEmail } from '@/modules/project-invitations/domain/project-invitation.entity';
import { toProjectInvitationReadModel } from '../project-invitation.mapper';
import { PROJECT_INVITATION_REPOSITORY } from '../tokens/project-invitations.tokens';
import type { ListMyProjectInvitationsQuery } from '../types/list-my-project-invitations.query';
import type { ProjectInvitationReadModel } from '../types/project-invitation-read-model.interface';
import type { ProjectInvitationRepository } from '../types/project-invitation-repository.interface';

/** Returns claimable invitations for the current signed-in email without requiring project membership. */
@Injectable()
export class ListMyProjectInvitationsUseCase implements UseCase<
	ListMyProjectInvitationsQuery,
	readonly ProjectInvitationReadModel[]
> {
	constructor(
		@Inject(PROJECT_INVITATION_REPOSITORY)
		private readonly invitations: ProjectInvitationRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
	) {}

	async execute(
		query: ListMyProjectInvitationsQuery,
	): Promise<readonly ProjectInvitationReadModel[]> {
		if (query.actor.email === null) {
			throw new ApplicationError('VALIDATION_FAILED', 'Current user has no email address.');
		}

		const invitations = await this.invitations.listPendingByEmail(
			normalizeInvitationEmail(query.actor.email),
			this.clock.now(),
		);
		return invitations.map(toProjectInvitationReadModel);
	}
}
