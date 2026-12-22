import type { Migration } from './migration';

/** Environments that came with an import, kept with the job until it is applied. */
export const importEnvironmentsMigration: Migration = {
	version: 9,
	name: 'import-environments',
	script: `
		ALTER TABLE import_jobs ADD COLUMN environments TEXT NOT NULL DEFAULT '[]';
	`,
};
