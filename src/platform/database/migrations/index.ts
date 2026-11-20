import { initialSchemaMigration } from './0001-initial-schema';
import type { Migration } from './migration';

/** Every schema change, oldest first. Append new migrations; never edit one that has shipped. */
export const schemaMigrations: readonly Migration[] = [initialSchemaMigration];

export const latestSchemaVersion = Math.max(
	...schemaMigrations.map((migration) => migration.version),
);
