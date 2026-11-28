import { Inject, Injectable } from '@nestjs/common';

import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { AuditAction } from '@/modules/audit-log/domain/types/audit-action.type';
import type { PublicAuthUser } from '@/platform/auth/types/public-auth-user.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { ProfilePictures } from '@/shared/application/types/profile-pictures.interface';
import type { SystemRole } from '@/shared/application/types/system-role.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { PROFILE_PICTURES } from '@/shared/application/tokens/profile-pictures.token';

import type { AccountAdministration } from '../types/account-administration.interface';

import { ACCOUNT_ADMINISTRATION } from '../tokens/admin.tokens';

/** What administrators do to accounts. Every action leaves an audit entry. */
@Injectable()
export class AdministerAccountsService {
	constructor(
		@Inject(ACCOUNT_ADMINISTRATION)
		private readonly accounts: AccountAdministration,
		@Inject(PROFILE_PICTURES)
		private readonly pictures: ProfilePictures,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
	) {}

	async create(
		actor: AuthenticatedActor,
		input: {
			readonly email: string;
			readonly displayName: string;
			readonly password: string;
			readonly systemRole: SystemRole;
		},
	): Promise<PublicAuthUser> {
		const account = await this.accounts.createUser(input);
		await this.record(actor, account, 'user.created', `Created the account ${account.email}.`);
		return account;
	}

	async update(
		actor: AuthenticatedActor,
		userId: EntityId,
		changes: {
			readonly status?: 'active' | 'disabled';
			readonly systemRole?: SystemRole;
			readonly displayName?: string;
			readonly emailVerified?: true;
		},
	): Promise<PublicAuthUser> {
		const account = await this.accounts.updateUserAdministration({ actor, userId, ...changes });
		await this.record(actor, account, 'user.updated', `Updated the account ${account.email}.`, {
			...changes,
		});
		return account;
	}

	async resetPassword(
		actor: AuthenticatedActor,
		userId: EntityId,
		password: string,
	): Promise<void> {
		const account = await this.accounts.resetPassword(userId, password);
		await this.record(
			actor,
			account,
			'user.password_reset',
			`Reset the password of ${account.email}.`,
		);
	}

	async setPicture(actor: AuthenticatedActor, userId: EntityId, content: Buffer): Promise<void> {
		await this.pictures.set(userId, content);
		await this.audit.execute({
			projectId: null,
			action: 'user.picture_updated',
			actor: toAuditActor(actor),
			subject: { type: 'user', id: userId },
			summary: 'Changed a profile picture.',
		});
	}

	private async record(
		actor: AuthenticatedActor,
		account: PublicAuthUser,
		action: AuditAction,
		summary: string,
		metadata?: Readonly<Record<string, unknown>>,
	): Promise<void> {
		await this.audit.execute({
			projectId: null,
			action,
			actor: toAuditActor(actor),
			subject: { type: 'user', id: account.id },
			summary,
			...(metadata === undefined ? {} : { metadata }),
		});
	}
}
