import { Inject, Injectable } from '@nestjs/common';

import type { SignUpSettingsRepository } from '@/modules/instance-settings/application/types/sign-up-settings-repository.interface';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { SignUpSettings } from '@/shared/application/types/sign-up-settings.interface';

import { defaultSignUpSettings } from '@/modules/instance-settings/domain/default-sign-up-settings';
import { RowReader } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';

/** There is one instance, so the table holds at most one row. */
const rowId = 'instance';

@Injectable()
export class SqlSignUpSettingsRepository implements SignUpSettingsRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async current(): Promise<SignUpSettings> {
		const [row] = await this.database.all('SELECT * FROM instance_settings WHERE id = ?', [
			rowId,
		]);
		if (row === undefined) return defaultSignUpSettings;
		const reader = new RowReader(row);
		return {
			password: reader.boolean('password_sign_up'),
			external: reader.boolean('external_sign_up'),
		};
	}

	async save(settings: SignUpSettings, updatedAt: Date): Promise<void> {
		await upsertRow(
			this.database,
			{ table: 'instance_settings', key: ['id'] },
			{
				id: rowId,
				password_sign_up: settings.password ? 1 : 0,
				external_sign_up: settings.external ? 1 : 0,
				updated_at: updatedAt.toISOString(),
			},
		);
	}
}
