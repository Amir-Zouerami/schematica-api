import { Inject, Injectable } from '@nestjs/common';

import type {
	MemberDirectory,
	MemberProfile,
} from '@/modules/access-control/application/types/member-directory.interface';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { placeholders } from '@/platform/database/sql/pagination';
import { readRows } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';

/** Reads member profiles from the local account table without loading credential columns. */
@Injectable()
export class SqlMemberDirectory implements MemberDirectory {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async findProfiles(
		userIds: readonly EntityId[],
	): Promise<ReadonlyMap<EntityId, MemberProfile>> {
		if (userIds.length === 0) return new Map();

		const rows = await this.database.all(
			`SELECT id, display_name, email FROM auth_users WHERE id IN (${placeholders(userIds.length)})`,
			userIds,
		);
		return new Map(
			readRows(rows, (row) => [
				row.entityId('id'),
				{ displayName: row.text('display_name'), email: row.text('email') },
			]),
		);
	}
}
