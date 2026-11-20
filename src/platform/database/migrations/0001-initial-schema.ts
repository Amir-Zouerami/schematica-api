import type { Migration } from './migration';

export const initialSchemaMigration: Migration = {
	version: 1,
	name: 'initial-schema',
	script: `
		CREATE TABLE auth_users (
			id TEXT PRIMARY KEY,
			email TEXT NOT NULL UNIQUE,
			display_name TEXT NOT NULL,
			password_hash TEXT NOT NULL,
			password_salt TEXT NOT NULL,
			status TEXT NOT NULL,
			system_role TEXT,
			created_at TEXT NOT NULL,
			updated_at TEXT NOT NULL,
			last_login_at TEXT
		);

		CREATE TABLE auth_sessions (
			id TEXT PRIMARY KEY,
			user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
			token_hash TEXT NOT NULL UNIQUE,
			created_at TEXT NOT NULL,
			expires_at TEXT NOT NULL,
			last_used_at TEXT NOT NULL,
			revoked_at TEXT
		);
		CREATE INDEX auth_sessions_user_idx ON auth_sessions (user_id, created_at);

		CREATE TABLE auth_api_tokens (
			id TEXT PRIMARY KEY,
			user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
			name TEXT NOT NULL,
			token_hash TEXT NOT NULL UNIQUE,
			created_at TEXT NOT NULL,
			expires_at TEXT,
			last_used_at TEXT,
			revoked_at TEXT
		);
		CREATE INDEX auth_api_tokens_user_idx ON auth_api_tokens (user_id, created_at);

		CREATE TABLE projects (
			id TEXT PRIMARY KEY,
			name TEXT NOT NULL,
			description TEXT,
			lint_policy TEXT NOT NULL,
			created_at TEXT NOT NULL,
			updated_at TEXT NOT NULL
		);
		CREATE INDEX projects_created_idx ON projects (created_at DESC, id);

		CREATE TABLE project_memberships (
			project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
			user_id TEXT NOT NULL,
			role TEXT NOT NULL,
			created_at TEXT NOT NULL,
			updated_at TEXT NOT NULL,
			PRIMARY KEY (project_id, user_id)
		);
		CREATE INDEX project_memberships_user_idx ON project_memberships (user_id);

		CREATE TABLE project_invitations (
			id TEXT PRIMARY KEY,
			project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
			email TEXT NOT NULL,
			role TEXT NOT NULL,
			status TEXT NOT NULL,
			inviter_user_id TEXT NOT NULL,
			inviter_display_name TEXT NOT NULL,
			inviter_email TEXT,
			accepted_by_user_id TEXT,
			expires_at TEXT NOT NULL,
			created_at TEXT NOT NULL,
			updated_at TEXT NOT NULL,
			accepted_at TEXT,
			revoked_at TEXT
		);
		CREATE INDEX project_invitations_project_idx ON project_invitations (project_id, created_at DESC);
		CREATE INDEX project_invitations_email_idx ON project_invitations (email, status);

		CREATE TABLE api_documents (
			project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
			source_import_job_id TEXT NOT NULL,
			revision INTEGER NOT NULL,
			title TEXT NOT NULL,
			version TEXT NOT NULL,
			openapi_version TEXT NOT NULL,
			path_count INTEGER NOT NULL,
			operation_count INTEGER NOT NULL,
			schema_count INTEGER NOT NULL,
			document TEXT NOT NULL,
			imported_at TEXT NOT NULL,
			updated_at TEXT NOT NULL
		);

		CREATE TABLE api_document_revisions (
			project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
			revision INTEGER NOT NULL,
			source_import_job_id TEXT NOT NULL,
			title TEXT NOT NULL,
			version TEXT NOT NULL,
			openapi_version TEXT NOT NULL,
			path_count INTEGER NOT NULL,
			operation_count INTEGER NOT NULL,
			schema_count INTEGER NOT NULL,
			document TEXT NOT NULL,
			created_at TEXT NOT NULL,
			PRIMARY KEY (project_id, revision)
		);

		CREATE TABLE api_environments (
			id TEXT PRIMARY KEY,
			project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
			name TEXT NOT NULL,
			name_key TEXT NOT NULL,
			description TEXT,
			created_at TEXT NOT NULL,
			updated_at TEXT NOT NULL,
			UNIQUE (project_id, name_key)
		);

		CREATE TABLE api_environment_variables (
			environment_id TEXT NOT NULL REFERENCES api_environments(id) ON DELETE CASCADE,
			position INTEGER NOT NULL,
			key TEXT NOT NULL,
			value TEXT NOT NULL,
			enabled INTEGER NOT NULL,
			secret INTEGER NOT NULL,
			description TEXT,
			PRIMARY KEY (environment_id, position)
		);

		CREATE TABLE import_jobs (
			id TEXT PRIMARY KEY,
			project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
			source_format TEXT NOT NULL,
			status TEXT NOT NULL,
			title TEXT NOT NULL,
			version TEXT NOT NULL,
			openapi_version TEXT NOT NULL,
			path_count INTEGER NOT NULL,
			operation_count INTEGER NOT NULL,
			schema_count INTEGER NOT NULL,
			document TEXT NOT NULL,
			warnings TEXT NOT NULL,
			created_at TEXT NOT NULL,
			applied_at TEXT
		);
		CREATE INDEX import_jobs_project_idx ON import_jobs (project_id, created_at DESC, id);

		CREATE TABLE export_jobs (
			id TEXT PRIMARY KEY,
			project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
			actor_user_id TEXT NOT NULL,
			status TEXT NOT NULL,
			format TEXT NOT NULL,
			file_name TEXT NOT NULL,
			content_type TEXT NOT NULL,
			content TEXT NOT NULL,
			warnings TEXT NOT NULL,
			title TEXT NOT NULL,
			version TEXT NOT NULL,
			operation_count INTEGER NOT NULL,
			generated_at TEXT NOT NULL,
			source_document_revision INTEGER NOT NULL,
			source_document_etag TEXT NOT NULL,
			created_at TEXT NOT NULL
		);
		CREATE INDEX export_jobs_project_idx ON export_jobs (project_id, created_at DESC, id);

		CREATE TABLE comment_threads (
			id TEXT PRIMARY KEY,
			project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
			resource_kind TEXT NOT NULL,
			resource_key TEXT NOT NULL,
			resource_label TEXT,
			resource_entity_id TEXT,
			resource_path TEXT,
			resource_method TEXT,
			resource_status_code TEXT,
			resource_media_type TEXT,
			resource_name TEXT,
			author_user_id TEXT NOT NULL,
			author_display_name TEXT NOT NULL,
			author_email TEXT,
			body TEXT NOT NULL,
			resolved INTEGER NOT NULL,
			resolved_by_user_id TEXT,
			resolved_by_display_name TEXT,
			resolved_by_email TEXT,
			resolved_at TEXT,
			created_at TEXT NOT NULL,
			updated_at TEXT NOT NULL
		);
		CREATE INDEX comment_threads_project_idx ON comment_threads (project_id, updated_at DESC);
		CREATE INDEX comment_threads_resource_idx ON comment_threads (project_id, resource_key);

		CREATE TABLE project_notifications (
			id TEXT PRIMARY KEY,
			project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
			recipient_user_id TEXT NOT NULL,
			kind TEXT NOT NULL,
			actor_user_id TEXT NOT NULL,
			actor_display_name TEXT NOT NULL,
			actor_email TEXT,
			subject_type TEXT NOT NULL,
			subject_id TEXT NOT NULL,
			resource_kind TEXT NOT NULL,
			resource_key TEXT NOT NULL,
			resource_label TEXT,
			resource_entity_id TEXT,
			resource_path TEXT,
			resource_method TEXT,
			resource_status_code TEXT,
			resource_media_type TEXT,
			resource_name TEXT,
			title TEXT NOT NULL,
			body TEXT NOT NULL,
			read_at TEXT,
			created_at TEXT NOT NULL,
			updated_at TEXT NOT NULL
		);
		CREATE INDEX project_notifications_recipient_idx
			ON project_notifications (project_id, recipient_user_id, created_at DESC);

		CREATE TABLE audit_events (
			id TEXT PRIMARY KEY,
			project_id TEXT NOT NULL,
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
		CREATE INDEX audit_events_project_idx ON audit_events (project_id, occurred_at DESC);
	`,
};
