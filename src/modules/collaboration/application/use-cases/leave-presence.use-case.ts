import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';

import type { LeavePresenceCommand } from '../types/collaboration-commands';
import type { CollaborationRepository } from '../types/collaboration-repository.interface';

import { COLLABORATION_REPOSITORY } from '../tokens/collaboration.tokens';

/** Removes the current user's live presence from a project. */
@Injectable()
export class LeavePresenceUseCase implements UseCase<
	LeavePresenceCommand,
	{ readonly left: boolean }
> {
	constructor(
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorize: ProjectAuthorizer,
		@Inject(COLLABORATION_REPOSITORY)
		private readonly collaboration: CollaborationRepository,
	) {}

	async execute(command: LeavePresenceCommand): Promise<{ readonly left: boolean }> {
		await this.authorize.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'api_document.read',
		});

		await this.collaboration.removePresence(command.projectId, command.actor.userId);
		return { left: true };
	}
}
