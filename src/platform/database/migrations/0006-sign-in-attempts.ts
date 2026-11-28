import type { Migration } from './migration';

/** How many times a password was tried or an account made, within a window. */
export const signInAttemptsMigration: Migration = {
	version: 6,
	name: 'sign-in-attempts',
	script: `
		CREATE TABLE auth_attempts (
			bucket TEXT PRIMARY KEY,
			attempts INTEGER NOT NULL,
			expires_at TEXT NOT NULL
		);
		CREATE INDEX auth_attempts_expiry_idx ON auth_attempts (expires_at);
	`,
};
