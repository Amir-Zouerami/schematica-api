import { Inject, Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';

import type { ExternalAccountSessions } from '@/platform/auth/types/external-account-sessions.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { SignUpPolicy } from '@/shared/application/types/sign-up-policy.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';

import { EXTERNAL_ACCOUNT_SESSIONS } from '@/platform/auth/tokens';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { SIGN_UP_POLICY } from '@/shared/application/tokens/sign-up-policy.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { LocalAuthSessionResult } from '../types/local-auth-session-result.interface';
import type { ExternalProfile } from './external-identity-provider';
import type { IdentityRepository } from './identity-repository';

import { IDENTITY_REPOSITORY } from './identity-repository';

/** Turns a provider's confirmation into a session, creating the account on the first visit. */
@Injectable()
export class ExternalSignInService {
	constructor(
		@Inject(EXTERNAL_ACCOUNT_SESSIONS)
		private readonly auth: ExternalAccountSessions,
		@Inject(IDENTITY_REPOSITORY)
		private readonly identities: IdentityRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(SIGN_UP_POLICY)
		private readonly signUp: SignUpPolicy,
	) {}

	async signIn(provider: string, profile: ExternalProfile): Promise<LocalAuthSessionResult> {
		return this.transactions.withTransaction(
			async () => {
				let userId = await this.identities.findUserId(provider, profile.subject);
				if (userId === null) {
					await this.assertMayJoin();
					// Nobody chose a password, so a random one keeps password sign-in closed. An
					// address that already has an account is refused here, never taken over.
					const account = await this.auth.createUser({
						email: profile.email,
						displayName: profile.displayName,
						password: randomBytes(32).toString('hex'),
						systemRole: 'guest',
					});
					userId = account.id;
					await this.identities.link(
						provider,
						profile.subject,
						userId,
						this.clock.now().toISOString(),
					);
				}

				const session = await this.auth.openSession(userId);
				if (session === null) {
					throw new ApplicationError(
						'UNAUTHORIZED',
						'This account has been deactivated.',
					);
				}
				return session;
			},
			{ label: 'auth.external_sign_in' },
		);
	}

	private async assertMayJoin(): Promise<void> {
		// A GitLab account starts as a guest, so one made first would leave no administrator.
		if (!(await this.auth.hasAccounts())) {
			throw new ApplicationError(
				'FORBIDDEN',
				'Create the first account with an email and password before using GitLab.',
			);
		}
		if (!(await this.signUp.current()).external) {
			throw new ApplicationError(
				'FORBIDDEN',
				'New accounts are not accepted. Ask an administrator for one.',
			);
		}
	}
}
