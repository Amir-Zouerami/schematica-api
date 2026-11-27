import { Inject, Injectable } from '@nestjs/common';

import type { RowReader } from '@/platform/database/sql/row-reader';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { readCount, readOptionalRow, readRows } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';

import type { LocalAuthSessionRepository } from '../types/local-auth-repository.interface';
import type { LocalAuthSessionState } from '../types/local-auth-session-state.interface';

/** A session is active until it is revoked or its expiry passes. */
const activeCondition = 'revoked_at IS NULL AND expires_at > ?';

/** Sessions are addressed by token hash; raw tokens are never stored. */
@Injectable()
export class SqlLocalAuthSessionRepository implements LocalAuthSessionRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async findById(sessionId: EntityId): Promise<LocalAuthSessionState | null> {
		const rows = await this.database.all('SELECT * FROM auth_sessions WHERE id = ?', [
			sessionId,
		]);
		return readOptionalRow(rows, toSessionState);
	}

	async findByTokenHash(tokenHash: string): Promise<LocalAuthSessionState | null> {
		const rows = await this.database.all('SELECT * FROM auth_sessions WHERE token_hash = ?', [
			tokenHash,
		]);
		return readOptionalRow(rows, toSessionState);
	}

	async listByUserId(userId: EntityId): Promise<readonly LocalAuthSessionState[]> {
		const rows = await this.database.all(
			'SELECT * FROM auth_sessions WHERE user_id = ? ORDER BY created_at DESC, id',
			[userId],
		);
		return readRows(rows, toSessionState);
	}

	async listActive(now: string): Promise<readonly LocalAuthSessionState[]> {
		const rows = await this.database.all(
			`SELECT * FROM auth_sessions WHERE ${activeCondition} ORDER BY created_at, id`,
			[now],
		);
		return readRows(rows, toSessionState);
	}

	async countInactive(now: string): Promise<number> {
		const rows = await this.database.all(
			`SELECT COUNT(*) AS total FROM auth_sessions WHERE NOT (${activeCondition})`,
			[now],
		);
		return readCount(rows);
	}

	async save(session: LocalAuthSessionState): Promise<void> {
		await upsertRow(
			this.database,
			{ table: 'auth_sessions', key: ['id'] },
			{
				id: session.id,
				user_id: session.userId,
				token_hash: session.tokenHash,
				created_at: session.createdAt,
				expires_at: session.expiresAt,
				last_used_at: session.lastUsedAt,
				revoked_at: session.revokedAt,
			},
		);
	}

	async touch(sessionId: EntityId, usedAt: string): Promise<void> {
		await this.database.run('UPDATE auth_sessions SET last_used_at = ? WHERE id = ?', [
			usedAt,
			sessionId,
		]);
	}

	revokeByUserId(userId: EntityId, revokedAt: string): Promise<number> {
		return this.database.run(
			'UPDATE auth_sessions SET revoked_at = ?, last_used_at = ? WHERE user_id = ? AND revoked_at IS NULL',
			[revokedAt, revokedAt, userId],
		);
	}

	deleteInactive(now: string): Promise<number> {
		return this.database.run(`DELETE FROM auth_sessions WHERE NOT (${activeCondition})`, [now]);
	}
}

function toSessionState(row: RowReader): LocalAuthSessionState {
	return {
		id: row.entityId('id'),
		userId: row.entityId('user_id'),
		tokenHash: row.text('token_hash'),
		createdAt: row.text('created_at'),
		expiresAt: row.text('expires_at'),
		lastUsedAt: row.text('last_used_at'),
		revokedAt: row.nullableText('revoked_at'),
	};
}
