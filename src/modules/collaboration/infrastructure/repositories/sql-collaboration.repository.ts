import { Inject, Injectable } from '@nestjs/common';

import type { CollaborationRepository } from '@/modules/collaboration/application/types/collaboration-repository.interface';
import type { SqlDatabase, SqlRow } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { CollaborationLock } from '@/modules/collaboration/domain/collaboration-lock.entity';
import { CollaborationPresence } from '@/modules/collaboration/domain/collaboration-presence.entity';
import {
	readCount,
	readOptionalRow,
	readRows,
	RowReader,
} from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';

import { storedLockSchema, storedPresenceSchema } from './collaboration-state.schemas';

/** Live locks and presence, shared through the database. Rows are short-lived and swept on use. */
@Injectable()
export class SqlCollaborationRepository implements CollaborationRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async savePresence(presence: CollaborationPresence): Promise<void> {
		const state = presence.toState();
		await upsertRow(
			this.database,
			{ table: 'collaboration_presences', key: ['project_id', 'user_id'] },
			{
				project_id: state.projectId,
				user_id: state.actor.userId,
				state: JSON.stringify(state),
				last_seen_at: state.lastSeenAt.toISOString(),
				expires_at: state.expiresAt.toISOString(),
			},
		);
	}

	async removePresence(projectId: EntityId, userId: EntityId): Promise<void> {
		await this.database.run(
			'DELETE FROM collaboration_presences WHERE project_id = ? AND user_id = ?',
			[projectId, userId],
		);
	}

	async listPresence(projectId: EntityId): Promise<readonly CollaborationPresence[]> {
		const rows = await this.database.all(
			'SELECT state FROM collaboration_presences WHERE project_id = ? ORDER BY last_seen_at, user_id',
			[projectId],
		);
		return readRows(rows, toPresence);
	}

	async saveLock(lock: CollaborationLock): Promise<void> {
		const state = lock.toState();
		await upsertRow(
			this.database,
			{ table: 'collaboration_locks', key: ['id'] },
			{
				id: state.id,
				project_id: state.projectId,
				resource_key: state.resource.key,
				state: JSON.stringify(state),
				created_at: state.createdAt.toISOString(),
				expires_at: state.expiresAt.toISOString(),
			},
		);
	}

	async findLockById(projectId: EntityId, lockId: EntityId): Promise<CollaborationLock | null> {
		return this.findLock('project_id = ? AND id = ?', [projectId, lockId]);
	}

	async findLockByResourceKey(
		projectId: EntityId,
		resourceKey: string,
	): Promise<CollaborationLock | null> {
		return this.findLock('project_id = ? AND resource_key = ?', [projectId, resourceKey]);
	}

	async listLocks(projectId: EntityId): Promise<readonly CollaborationLock[]> {
		const rows = await this.database.all(
			'SELECT state FROM collaboration_locks WHERE project_id = ? ORDER BY created_at, id',
			[projectId],
		);
		return readRows(rows, toLock);
	}

	async deleteLock(projectId: EntityId, lockId: EntityId): Promise<void> {
		await this.database.run('DELETE FROM collaboration_locks WHERE project_id = ? AND id = ?', [
			projectId,
			lockId,
		]);
	}

	async deleteProjectState(projectId: EntityId): Promise<void> {
		await this.database.run('DELETE FROM collaboration_presences WHERE project_id = ?', [
			projectId,
		]);
		await this.database.run('DELETE FROM collaboration_locks WHERE project_id = ?', [
			projectId,
		]);
	}

	async deleteExpired(now: Date): Promise<number> {
		const instant = now.toISOString();
		const presences = await this.database.run(
			'DELETE FROM collaboration_presences WHERE expires_at <= ?',
			[instant],
		);
		const locks = await this.database.run(
			'DELETE FROM collaboration_locks WHERE expires_at <= ?',
			[instant],
		);
		return presences + locks;
	}

	async countActive(now: Date): Promise<{ readonly presences: number; readonly locks: number }> {
		await this.deleteExpired(now);
		return {
			presences: readCount(
				await this.database.all('SELECT COUNT(*) AS total FROM collaboration_presences'),
			),
			locks: readCount(
				await this.database.all('SELECT COUNT(*) AS total FROM collaboration_locks'),
			),
		};
	}

	private async findLock(
		condition: string,
		params: readonly string[],
	): Promise<CollaborationLock | null> {
		const rows: readonly SqlRow[] = await this.database.all(
			`SELECT state FROM collaboration_locks WHERE ${condition}`,
			params,
		);
		return readOptionalRow(rows, toLock);
	}
}

function toLock(row: RowReader): CollaborationLock {
	return CollaborationLock.rehydrate(row.json('state', storedLockSchema));
}

function toPresence(row: RowReader): CollaborationPresence {
	return CollaborationPresence.rehydrate(row.json('state', storedPresenceSchema));
}
