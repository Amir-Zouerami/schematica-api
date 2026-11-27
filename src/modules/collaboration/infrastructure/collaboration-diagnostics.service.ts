import { Inject, Injectable } from '@nestjs/common';

import type { Clock } from '@/shared/application/types/clock.interface';

import { CLOCK } from '@/shared/application/tokens/clock.token';

import type { CollaborationPolicy } from '../application/types/collaboration-policy.interface';
import type { CollaborationRepository } from '../application/types/collaboration-repository.interface';
import type { CollaborationDiagnostics } from '../application/types/collaboration-results';

import {
	COLLABORATION_POLICY,
	COLLABORATION_REPOSITORY,
} from '../application/tokens/collaboration.tokens';

/** Diagnostics adapter for live collaboration state. */
@Injectable()
export class CollaborationDiagnosticsService {
	constructor(
		@Inject(COLLABORATION_REPOSITORY)
		private readonly collaboration: CollaborationRepository,
		@Inject(COLLABORATION_POLICY)
		private readonly policy: CollaborationPolicy,
		@Inject(CLOCK)
		private readonly clock: Clock,
	) {}

	async getDiagnostics(): Promise<CollaborationDiagnostics> {
		const active = await this.collaboration.countActive(this.clock.now());
		return {
			websocketEnabled: this.policy.websocketEnabled,
			websocketPath: this.policy.websocketPath,
			provider: 'in-memory',
			presenceTtlSeconds: this.policy.presenceTtlSeconds,
			lockTtlSeconds: this.policy.lockTtlSeconds,
			activePresences: active.presences,
			activeLocks: active.locks,
		};
	}
}
