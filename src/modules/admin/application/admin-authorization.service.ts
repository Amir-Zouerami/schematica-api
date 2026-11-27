import { Inject, Injectable } from '@nestjs/common';

import type { AccountDirectory } from '@/shared/application/types/account-directory.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { ApplicationError } from '@/shared/application/application-error';
import { ACCOUNT_DIRECTORY } from '@/shared/application/tokens/account-directory.token';
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';

/**
 * Instance-wide admin guard for operational endpoints. Project access-control intentionally stays
 * separate; this guard is only for self-hosted instance administration such as users and snapshots.
 */
@Injectable()
export class AdminAuthorizationService {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		@Inject(ACCOUNT_DIRECTORY)
		private readonly auth: AccountDirectory,
	) {}

	async getRequiredAdminActor(): Promise<AuthenticatedActor> {
		const actor = this.currentActor.getRequiredActor();
		if (actor.systemRole === 'admin') return actor;

		const user = await this.auth.getUser(actor);
		if (user.systemRole === 'admin' && user.status === 'active') return actor;

		throw new ApplicationError('FORBIDDEN', 'Instance administrator access is required.');
	}
}
