import type { Migration } from './migration';

/** Remembers which exports carry environment values, since not everyone may download those. */
export const exportEnvironmentFlagMigration: Migration = {
	version: 3,
	name: 'export-environment-flag',
	script: `
		ALTER TABLE export_jobs ADD COLUMN contains_environment INTEGER NOT NULL DEFAULT 0;
	`,
};
