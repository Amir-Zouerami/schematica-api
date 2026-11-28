import { Inject, Injectable } from '@nestjs/common';

import type {
	AttemptBudget,
	AttemptLimiter,
} from '@/shared/application/types/attempt-limiter.interface';
import type { ClientAddressProvider } from '@/shared/application/types/client-address-provider.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ATTEMPT_LIMITER } from '@/shared/application/tokens/attempt-limiter.token';
import { CLIENT_ADDRESS_PROVIDER } from '@/shared/application/tokens/client-address-provider.token';

const quarterHour = 15 * 60;
const hour = 60 * 60;

/** How often passwords may be tried and accounts made. Only failures count against a password. */
@Injectable()
export class SignInThrottle {
	constructor(
		@Inject(ATTEMPT_LIMITER)
		private readonly limiter: AttemptLimiter,
		@Inject(CLIENT_ADDRESS_PROVIDER)
		private readonly client: ClientAddressProvider,
	) {}

	signIn<TResult>(email: string, attempt: () => Promise<TResult>): Promise<TResult> {
		const address = this.client.getClientAddress();
		const account = email.trim().toLowerCase();
		return this.countingFailures(
			[
				{ key: `sign-in:${account}:${address}`, limit: 5, windowSeconds: quarterHour },
				// Many accounts tried from one place, and one account tried from many.
				{ key: `sign-in-from:${address}`, limit: 30, windowSeconds: quarterHour },
				{ key: `sign-in-to:${account}`, limit: 100, windowSeconds: hour },
			],
			attempt,
		);
	}

	changePassword<TResult>(userId: EntityId, attempt: () => Promise<TResult>): Promise<TResult> {
		return this.countingFailures(
			[{ key: `password:${userId}`, limit: 5, windowSeconds: quarterHour }],
			attempt,
		);
	}

	/** Each one is a message in somebody's inbox. */
	async verificationMail<TResult>(
		userId: EntityId,
		send: () => Promise<TResult>,
	): Promise<TResult> {
		await this.limiter.take([{ key: `verification:${userId}`, limit: 3, windowSeconds: hour }]);
		return send();
	}

	/** Every registration counts, successful or not: each one may leave an account behind. */
	async register<TResult>(attempt: () => Promise<TResult>): Promise<TResult> {
		await this.limiter.take([
			{
				key: `register-from:${this.client.getClientAddress()}`,
				limit: 10,
				windowSeconds: hour,
			},
		]);
		return attempt();
	}

	private async countingFailures<TResult>(
		budgets: readonly AttemptBudget[],
		attempt: () => Promise<TResult>,
	): Promise<TResult> {
		await this.limiter.take(budgets);
		const result = await attempt();
		await this.limiter.giveBack(budgets);
		return result;
	}
}
