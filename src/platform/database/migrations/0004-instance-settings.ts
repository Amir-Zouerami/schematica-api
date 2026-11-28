import type { Migration } from './migration';

/** Choices administrators make about the whole instance. */
export const instanceSettingsMigration: Migration = {
	version: 4,
	name: 'instance-settings',
	script: `
		CREATE TABLE instance_settings (
			id TEXT PRIMARY KEY,
			password_sign_up INTEGER NOT NULL,
			external_sign_up INTEGER NOT NULL,
			updated_at TEXT NOT NULL
		);
	`,
};
