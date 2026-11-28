import type { Migration } from './migration';

/**
 * Who is looking at what, and who holds which edit lock. Kept in the database so it survives a
 * restart and is the same for every server of an installation.
 */
export const sharedCollaborationMigration: Migration = {
	version: 5,
	name: 'shared-collaboration',
	script: `
		CREATE TABLE collaboration_presences (
			project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
			user_id TEXT NOT NULL,
			state TEXT NOT NULL,
			last_seen_at TEXT NOT NULL,
			expires_at TEXT NOT NULL,
			PRIMARY KEY (project_id, user_id)
		);
		CREATE INDEX collaboration_presences_expiry_idx ON collaboration_presences (expires_at);

		CREATE TABLE collaboration_locks (
			id TEXT PRIMARY KEY,
			project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
			resource_key TEXT NOT NULL,
			state TEXT NOT NULL,
			created_at TEXT NOT NULL,
			expires_at TEXT NOT NULL,
			UNIQUE (project_id, resource_key)
		);
		CREATE INDEX collaboration_locks_expiry_idx ON collaboration_locks (expires_at);
	`,
};
