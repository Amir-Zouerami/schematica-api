import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { CLOCK } from '@/shared/application/tokens/clock.token';

import type { GetCollaborationStateQuery } from '../types/collaboration-commands';
import type { CollaborationRepository } from '../types/collaboration-repository.interface';
import type { CollaborationStateResult } from '../types/collaboration-results';

import { COLLABORATION_REPOSITORY } from '../tokens/collaboration.tokens';

/** Reads live collaboration state after pruning stale presences and locks. */
@Injectable()
export class GetCollaborationStateUseCase implements UseCase<
	GetCollaborationStateQuery,
	CollaborationStateResult
> {
	constructor(
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorize: ProjectAuthorizer,
		@Inject(COLLABORATION_REPOSITORY)
		private readonly collaboration: CollaborationRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
	) {}

	async execute(query: GetCollaborationStateQuery): Promise<CollaborationStateResult> {
		await this.authorize.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'api_document.read',
		});

		const now = this.clock.now();
		const staleItemsRemoved = await this.collaboration.deleteExpired(now);
		const [presences, locks] = await Promise.all([
			this.collaboration.listPresence(query.projectId),
			this.collaboration.listLocks(query.projectId),
		]);

		return {
			state: {
				presences: presences
					.filter((presence) => !presence.isExpired(now))
					.map((presence) => presence.toState()),
				locks: locks.filter((lock) => !lock.isExpired(now)).map((lock) => lock.toState()),
				staleItemsRemoved,
			},
		};
	}
}
