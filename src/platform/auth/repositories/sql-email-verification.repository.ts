import { Inject, Injectable } from '@nestjs/common';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { readOptionalRow } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';

import type {
	EmailVerificationRepository,
	PendingEmailVerification,
} from '../types/email-verification-repository.interface';

@Injectable()
export class SqlEmailVerificationRepository implements EmailVerificationRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async save(pending: PendingEmailVerification): Promise<void> {
		await upsertRow(
			this.database,
			{ table: 'auth_email_verifications', key: ['user_id'] },
			{
				user_id: pending.userId,
				token_hash: pending.tokenHash,
				expires_at: pending.expiresAt,
			},
		);
	}

	async findByTokenHash(tokenHash: string): Promise<PendingEmailVerification | null> {
		const rows = await this.database.all(
			'SELECT * FROM auth_email_verifications WHERE token_hash = ?',
			[tokenHash],
		);
		return readOptionalRow(rows, (row) => ({
			userId: row.entityId('user_id'),
			tokenHash: row.text('token_hash'),
			expiresAt: row.text('expires_at'),
		}));
	}

	async deleteByUserId(userId: EntityId): Promise<void> {
		await this.database.run('DELETE FROM auth_email_verifications WHERE user_id = ?', [userId]);
	}
}
