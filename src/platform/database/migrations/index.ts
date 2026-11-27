import type { Migration } from './migration';

import { initialSchemaMigration } from './0001-initial-schema';
import { teamsAccessAndAccountsMigration } from './0002-teams-access-and-accounts';
import { exportEnvironmentFlagMigration } from './0003-export-environment-flag';

/** Every schema change, oldest first. Append new migrations; never edit one that has shipped. */
export const schemaMigrations: readonly Migration[] = [
	initialSchemaMigration,
	teamsAccessAndAccountsMigration,
	exportEnvironmentFlagMigration,
];

export const latestSchemaVersion = Math.max(
	...schemaMigrations.map((migration) => migration.version),
);
