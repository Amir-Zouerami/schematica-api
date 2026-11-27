import type { Migration } from './migration';

/**
 * Teams, project access for teams and denials, related links, account pictures, external sign-in
 * identities, and audit events that belong to the instance rather than to one project.
 */
export const teamsAccessAndAccountsMigration: Migration = {
	version: 2,
	name: 'teams-access-and-accounts',
	script: `
		ALTER TABLE export_jobs ADD COLUMN contains_environment INTEGER NOT NULL DEFAULT 0;

		ALTER TABLE auth_users ADD COLUMN picture_key TEXT;
		ALTER TABLE auth_users ADD COLUMN picture_type TEXT;

		CREATE TABLE auth_identities (
			provider TEXT NOT NULL,
			subject TEXT NOT NULL,
			user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
			created_at TEXT NOT NULL,
			PRIMARY KEY (provider, subject)
		);

		CREATE TABLE teams (
			id TEXT PRIMARY KEY,
			name TEXT NOT NULL,
			name_key TEXT NOT NULL UNIQUE,
			created_at TEXT NOT NULL,
			updated_at TEXT NOT NULL
		);

		CREATE TABLE team_members (
			team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
			user_id TEXT NOT NULL,
			PRIMARY KEY (team_id, user_id)
		);
		CREATE INDEX team_members_user_idx ON team_members (user_id);

		CREATE TABLE project_team_grants (
			project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
			team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
			role TEXT NOT NULL,
			PRIMARY KEY (project_id, team_id)
		);

		CREATE TABLE project_denials (
			project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
			user_id TEXT NOT NULL,
			PRIMARY KEY (project_id, user_id)
		);
		CREATE INDEX project_denials_user_idx ON project_denials (user_id);

		CREATE TABLE project_links (
			project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
			position INTEGER NOT NULL,
			name TEXT NOT NULL,
			url TEXT NOT NULL,
			PRIMARY KEY (project_id, position)
		);

		CREATE TABLE audit_events_next (
			id TEXT PRIMARY KEY,
			project_id TEXT,
			action TEXT NOT NULL,
			actor_type TEXT NOT NULL,
			actor_id TEXT,
			actor_display_name TEXT,
			subject_type TEXT NOT NULL,
			subject_id TEXT,
			summary TEXT NOT NULL,
			metadata TEXT NOT NULL,
			occurred_at TEXT NOT NULL
		);
		INSERT INTO audit_events_next
			SELECT id, project_id, action, actor_type, actor_id, actor_display_name,
				subject_type, subject_id, summary, metadata, occurred_at
			FROM audit_events;
		DROP TABLE audit_events;
		ALTER TABLE audit_events_next RENAME TO audit_events;
		CREATE INDEX audit_events_project_idx ON audit_events (project_id, occurred_at DESC);
		CREATE INDEX audit_events_time_idx ON audit_events (occurred_at DESC);
	`,
};
