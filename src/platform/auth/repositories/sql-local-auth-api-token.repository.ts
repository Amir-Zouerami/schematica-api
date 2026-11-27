import { Inject, Injectable } from '@nestjs/common';

import type { RowReader } from '@/platform/database/sql/row-reader';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { readCount, readOptionalRow, readRows } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';

import type { LocalAuthApiTokenState } from '../types/local-auth-api-token-state.interface';
import type { LocalAuthApiTokenRepository } from '../types/local-auth-repository.interface';

/** A token is active until it is revoked or its optional expiry passes. */
const activeCondition = 'revoked_at IS NULL AND (expires_at IS NULL OR expires_at > ?)';

/** API tokens are addressed by token hash; raw tokens are never stored. */
@Injectable()
export class SqlLocalAuthApiTokenRepository implements LocalAuthApiTokenRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async findById(apiTokenId: EntityId): Promise<LocalAuthApiTokenState | null> {
		const rows = await this.database.all('SELECT * FROM auth_api_tokens WHERE id = ?', [
			apiTokenId,
		]);
		return readOptionalRow(rows, toApiTokenState);
	}

	async findByTokenHash(tokenHash: string): Promise<LocalAuthApiTokenState | null> {
		const rows = await this.database.all('SELECT * FROM auth_api_tokens WHERE token_hash = ?', [
			tokenHash,
		]);
		return readOptionalRow(rows, toApiTokenState);
	}

	async listByUserId(userId: EntityId): Promise<readonly LocalAuthApiTokenState[]> {
		const rows = await this.database.all(
			'SELECT * FROM auth_api_tokens WHERE user_id = ? ORDER BY created_at DESC, id',
			[userId],
		);
		return readRows(rows, toApiTokenState);
	}

	async listActive(now: string): Promise<readonly LocalAuthApiTokenState[]> {
		const rows = await this.database.all(
			`SELECT * FROM auth_api_tokens WHERE ${activeCondition} ORDER BY created_at, id`,
			[now],
		);
		return readRows(rows, toApiTokenState);
	}

	async countInactive(now: string): Promise<number> {
		const rows = await this.database.all(
			`SELECT COUNT(*) AS total FROM auth_api_tokens WHERE NOT (${activeCondition})`,
			[now],
		);
		return readCount(rows);
	}

	async save(apiToken: LocalAuthApiTokenState): Promise<void> {
		await upsertRow(
			this.database,
			{ table: 'auth_api_tokens', key: ['id'] },
			{
				id: apiToken.id,
				user_id: apiToken.userId,
				name: apiToken.name,
				token_hash: apiToken.tokenHash,
				created_at: apiToken.createdAt,
				expires_at: apiToken.expiresAt,
				last_used_at: apiToken.lastUsedAt,
				revoked_at: apiToken.revokedAt,
			},
		);
	}

	async touch(apiTokenId: EntityId, usedAt: string): Promise<void> {
		await this.database.run('UPDATE auth_api_tokens SET last_used_at = ? WHERE id = ?', [
			usedAt,
			apiTokenId,
		]);
	}

	revokeByUserId(userId: EntityId, revokedAt: string): Promise<number> {
		return this.database.run(
			'UPDATE auth_api_tokens SET revoked_at = ?, last_used_at = ? WHERE user_id = ? AND revoked_at IS NULL',
			[revokedAt, revokedAt, userId],
		);
	}

	deleteInactive(now: string): Promise<number> {
		return this.database.run(`DELETE FROM auth_api_tokens WHERE NOT (${activeCondition})`, [
			now,
		]);
	}
}

function toApiTokenState(row: RowReader): LocalAuthApiTokenState {
	return {
		id: row.entityId('id'),
		userId: row.entityId('user_id'),
		name: row.text('name'),
		tokenHash: row.text('token_hash'),
		createdAt: row.text('created_at'),
		expiresAt: row.nullableText('expires_at'),
		lastUsedAt: row.nullableText('last_used_at'),
		revokedAt: row.nullableText('revoked_at'),
	};
}
