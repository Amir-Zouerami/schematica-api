import { Inject, Injectable } from '@nestjs/common';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { RowReader } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';

import type { IdentityRepository } from './identity-repository';

@Injectable()
export class SqlIdentityRepository implements IdentityRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async findUserId(provider: string, subject: string): Promise<EntityId | null> {
		const [row] = await this.database.all(
			'SELECT user_id FROM auth_identities WHERE provider = ? AND subject = ?',
			[provider, subject],
		);
		return row === undefined ? null : new RowReader(row).entityId('user_id');
	}

	async link(provider: string, subject: string, userId: EntityId, at: string): Promise<void> {
		await this.database.run(
			'INSERT INTO auth_identities (provider, subject, user_id, created_at) VALUES (?, ?, ?, ?)',
			[provider, subject, userId, at],
		);
	}
}
