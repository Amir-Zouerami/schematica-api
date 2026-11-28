import type { Migration } from './migration';

/**
 * Which addresses are known to belong to their account. Accounts that already exist are trusted:
 * they were made before anyone could tell them apart.
 */
export const emailVerificationMigration: Migration = {
	version: 7,
	name: 'email-verification',
	script: `
		ALTER TABLE auth_users ADD COLUMN email_verified_at TEXT;
		UPDATE auth_users SET email_verified_at = created_at;

		CREATE TABLE auth_email_verifications (
			user_id TEXT PRIMARY KEY REFERENCES auth_users(id) ON DELETE CASCADE,
			token_hash TEXT NOT NULL UNIQUE,
			expires_at TEXT NOT NULL
		);
	`,
};
