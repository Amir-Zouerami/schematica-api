import type { Migration } from './migration';

import { initialSchemaMigration } from './0001-initial-schema';
import { teamsAccessAndAccountsMigration } from './0002-teams-access-and-accounts';
import { exportEnvironmentFlagMigration } from './0003-export-environment-flag';
import { instanceSettingsMigration } from './0004-instance-settings';
import { sharedCollaborationMigration } from './0005-shared-collaboration';
import { signInAttemptsMigration } from './0006-sign-in-attempts';
import { emailVerificationMigration } from './0007-email-verification';
import { namespacesMigration } from './0008-namespaces';
import { importEnvironmentsMigration } from './0009-import-environments';

/** Every schema change, oldest first. Append new migrations; never edit one that has shipped. */
export const schemaMigrations: readonly Migration[] = [
	initialSchemaMigration,
	teamsAccessAndAccountsMigration,
	exportEnvironmentFlagMigration,
	instanceSettingsMigration,
	sharedCollaborationMigration,
	signInAttemptsMigration,
	emailVerificationMigration,
	namespacesMigration,
	importEnvironmentsMigration,
];

export const latestSchemaVersion = Math.max(
	...schemaMigrations.map((migration) => migration.version),
);
