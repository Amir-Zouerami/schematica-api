import { Inject, Injectable } from '@nestjs/common';

import type { AccountDirectory } from '@/shared/application/types/account-directory.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';
import type { CurrentAdminProvider } from '@/shared/application/types/current-admin-provider.interface';
import type { InstanceAuthorizer } from '@/shared/application/types/instance-authorizer.interface';

import { ApplicationError } from '@/shared/application/application-error';
import { ACCOUNT_DIRECTORY } from '@/shared/application/tokens/account-directory.token';
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';

/**
 * Instance-wide admin guard for operational endpoints. Project access-control intentionally stays
 * separate; this guard is only for self-hosted instance administration such as users and snapshots.
 */
@Injectable()
export class AdminAuthorizationService implements InstanceAuthorizer, CurrentAdminProvider {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		@Inject(ACCOUNT_DIRECTORY)
		private readonly auth: AccountDirectory,
	) {}

	async requireAdmin(actor: AuthenticatedActor): Promise<void> {
		// The stored account decides, so a demoted administrator loses access at once.
		const user = await this.auth.getUser(actor);
		if (user.systemRole === 'admin' && user.status === 'active') return;

		throw new ApplicationError('FORBIDDEN', 'Instance administrator access is required.');
	}

	async getRequiredAdminActor(): Promise<AuthenticatedActor> {
		const actor = this.currentActor.getRequiredActor();
		await this.requireAdmin(actor);
		return actor;
	}
}
