import { Inject, Injectable } from '@nestjs/common';

import type { Clock } from '@/shared/application/types/clock.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { CLOCK } from '@/shared/application/tokens/clock.token';

import type { CollaborationRepository } from '../types/collaboration-repository.interface';

import { COLLABORATION_REPOSITORY } from '../tokens/collaboration.tokens';

/** Prunes stale collaboration state. This is exposed for diagnostics and future scheduled jobs. */
@Injectable()
export class CleanupCollaborationStateUseCase implements UseCase<
	void,
	{ readonly removed: number }
> {
	constructor(
		@Inject(COLLABORATION_REPOSITORY)
		private readonly collaboration: CollaborationRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
	) {}

	async execute(): Promise<{ readonly removed: number }> {
		return { removed: await this.collaboration.deleteExpired(this.clock.now()) };
	}
}
