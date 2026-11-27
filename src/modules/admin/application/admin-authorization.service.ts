import { Injectable } from '@nestjs/common';

import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';

import { LocalAuthService } from '@/platform/auth/local-auth.service';
import { CurrentActorService } from '@/platform/identity/current-actor.service';
import { ApplicationError } from '@/shared/application/application-error';

/**
 * Instance-wide admin guard for operational endpoints. Project access-control intentionally stays
 * separate; this guard is only for self-hosted instance administration such as users and snapshots.
 */
@Injectable()
export class AdminAuthorizationService {
	constructor(
		private readonly currentActor: CurrentActorService,
		private readonly auth: LocalAuthService,
	) {}

	async getRequiredAdminActor(): Promise<AuthenticatedActor> {
		const actor = this.currentActor.getRequiredActor();
		if (actor.systemRole === 'admin') return actor;

		const user = await this.auth.getUser(actor);
		if (user.systemRole === 'admin' && user.status === 'active') return actor;

		throw new ApplicationError('FORBIDDEN', 'Instance administrator access is required.');
	}
}
