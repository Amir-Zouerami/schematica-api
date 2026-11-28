import { Inject, Injectable } from '@nestjs/common';

import type { Clock } from '@/shared/application/types/clock.interface';
import type { MailSender } from '@/shared/application/types/mail-sender.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { MAIL_SENDER } from '@/shared/application/tokens/mail-sender.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { EmailVerificationRepository } from './types/email-verification-repository.interface';
import type { EmailVerification } from './types/email-verification.interface';
import type { LocalAuthUserRepository } from './types/local-auth-repository.interface';

import { EnvService } from '../config/env.service';
import { SessionTokenService } from './crypto/session-token.service';
import { EMAIL_VERIFICATION_REPOSITORY, LOCAL_AUTH_USER_REPOSITORY } from './tokens';

const linkLifetimeHours = 24;

@Injectable()
export class EmailVerificationService implements EmailVerification {
	constructor(
		private readonly env: EnvService,
		private readonly tokens: SessionTokenService,
		@Inject(MAIL_SENDER)
		private readonly mail: MailSender,
		@Inject(LOCAL_AUTH_USER_REPOSITORY)
		private readonly users: LocalAuthUserRepository,
		@Inject(EMAIL_VERIFICATION_REPOSITORY)
		private readonly pending: EmailVerificationRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
	) {}

	get canSend(): boolean {
		return this.mail.enabled;
	}

	async sendLink(userId: EntityId): Promise<void> {
		if (!this.canSend) {
			throw new ApplicationError(
				'UNPROCESSABLE_OPERATION',
				'This server cannot send mail. Ask an administrator to confirm your address.',
			);
		}
		const user = await this.users.findById(userId);
		if (user === null || user.emailVerifiedAt !== undefined) return;

		const { token, tokenHash } = this.tokens.issue();
		await this.pending.save({
			userId,
			tokenHash,
			expiresAt: new Date(
				this.clock.now().getTime() + linkLifetimeHours * 60 * 60 * 1000,
			).toISOString(),
		});
		// In the fragment, which browsers never send to a server or write to its logs.
		const link = `${this.env.appPublicUrl.replace(/\/$/u, '')}/verify-email#token=${token}`;
		await this.mail.send({
			to: user.email,
			subject: `Confirm your email address for ${this.env.appName}`,
			text: [
				`Hello ${user.displayName},`,
				'',
				'Open this link to confirm that this address is yours:',
				link,
				'',
				`It works once, for ${String(linkLifetimeHours)} hours. If you did not create an account, ignore this message.`,
			].join('\n'),
		});
	}

	confirm(token: string): Promise<void> {
		return this.transactions.withTransaction(
			async () => {
				const now = this.clock.now().toISOString();
				const found = await this.pending.findByTokenHash(this.tokens.hash(token));
				const user =
					found === null || found.expiresAt <= now
						? null
						: await this.users.findById(found.userId);
				if (user === null) {
					throw new ApplicationError(
						'RESOURCE_NOT_FOUND',
						'This confirmation link is invalid or has expired.',
					);
				}
				await this.users.save({ ...user, emailVerifiedAt: now, updatedAt: now });
				await this.pending.deleteByUserId(user.id);
			},
			{ label: 'auth.confirm_email' },
		);
	}
}
