import { Inject, Injectable } from '@nestjs/common';

import type { RowReader } from '@/platform/database/sql/row-reader';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { readOptionalRow, readRows } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';
import { systemRoles } from '@/shared/application/types/system-role.type';

import type { LocalAuthUserRepository } from '../types/local-auth-repository.interface';
import type { LocalAuthUserState } from '../types/local-auth-user-state.interface';

const userStatuses = ['active', 'disabled'] as const;

@Injectable()
export class SqlLocalAuthUserRepository implements LocalAuthUserRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async findById(userId: EntityId): Promise<LocalAuthUserState | null> {
		const rows = await this.database.all('SELECT * FROM auth_users WHERE id = ?', [userId]);
		return readOptionalRow(rows, toUserState);
	}

	async findByEmail(email: string): Promise<LocalAuthUserState | null> {
		const rows = await this.database.all('SELECT * FROM auth_users WHERE email = ?', [
			normalizeEmail(email),
		]);
		return readOptionalRow(rows, toUserState);
	}

	async list(): Promise<readonly LocalAuthUserState[]> {
		const rows = await this.database.all('SELECT * FROM auth_users ORDER BY created_at, id');
		return readRows(rows, toUserState);
	}

	async hasAny(): Promise<boolean> {
		return (await this.database.all('SELECT 1 AS one FROM auth_users LIMIT 1')).length > 0;
	}

	async recordLogin(userId: EntityId, loggedInAt: string): Promise<void> {
		await this.database.run(
			'UPDATE auth_users SET last_login_at = ?, updated_at = ? WHERE id = ?',
			[loggedInAt, loggedInAt, userId],
		);
	}

	async save(user: LocalAuthUserState): Promise<void> {
		await this.database.transaction(async () => {
			const duplicates = await this.database.all(
				'SELECT id FROM auth_users WHERE email = ? AND id <> ?',
				[user.email, user.id],
			);
			if (duplicates.length > 0) {
				throw new Error(`Local auth user email already exists: ${user.email}.`);
			}

			await upsertRow(
				this.database,
				{ table: 'auth_users', key: ['id'] },
				{
					id: user.id,
					email: user.email,
					display_name: user.displayName,
					password_hash: user.passwordHash,
					password_salt: user.passwordSalt,
					status: user.status,
					system_role: user.systemRole ?? null,
					created_at: user.createdAt,
					updated_at: user.updatedAt,
					last_login_at: user.lastLoginAt,
					picture_key: user.pictureKey ?? null,
					picture_type: user.pictureType ?? null,
					email_verified_at: user.emailVerifiedAt ?? null,
				},
			);
		});
	}
}

function toUserState(row: RowReader): LocalAuthUserState {
	const systemRole = row.nullableOneOf('system_role', systemRoles);
	const pictureKey = row.nullableText('picture_key');
	const pictureType = row.nullableText('picture_type');
	const emailVerifiedAt = row.nullableText('email_verified_at');
	return {
		id: row.entityId('id'),
		email: row.text('email'),
		displayName: row.text('display_name'),
		passwordHash: row.text('password_hash'),
		passwordSalt: row.text('password_salt'),
		status: row.oneOf('status', userStatuses),
		...(systemRole === null ? {} : { systemRole }),
		createdAt: row.text('created_at'),
		updatedAt: row.text('updated_at'),
		lastLoginAt: row.nullableText('last_login_at'),
		...(pictureKey === null ? {} : { pictureKey }),
		...(pictureType === null ? {} : { pictureType }),
		...(emailVerifiedAt === null ? {} : { emailVerifiedAt }),
	};
}

function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}
