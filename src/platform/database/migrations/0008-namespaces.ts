import { defaultNamespaceId } from '@/shared/domain/default-namespace';

import type { Migration } from './migration';

const createdAt = new Date().toISOString();

/**
 * Gives every project after the first of those sharing a name, regardless of case, a suffix that
 * says it is a copy. The suffix of one pass can already be a name another project has, so the
 * passes that follow use ever more distinctive suffixes: the project's own id ends it for good.
 */
function renameLaterDuplicates(suffix: string, keep = 120): string {
	return `UPDATE projects SET name = substr(projects.name, 1, ${String(keep)}) || ${suffix}
		FROM (
			SELECT id, ROW_NUMBER() OVER (
				PARTITION BY lower(trim(name)) ORDER BY created_at, id
			) AS copy_number
			FROM projects
		) AS ranked
		WHERE projects.id = ranked.id AND ranked.copy_number > 1;`;
}

/**
 * Namespaces group projects and can give people and teams a role on every project inside them.
 *
 * `projects.namespace_id` is filled for every row here and always set by the application, but it
 * cannot be declared NOT NULL: SQLite only adds a column that references another table when it
 * defaults to NULL, and rebuilding `projects` would cascade-delete everything that hangs off it.
 *
 * Names were never unique before. Of the projects that now collide inside the default namespace the
 * oldest keeps its name and each later one gets ` (2)`, ` (3)` and so on. When that is a name a
 * project already has, it gets part of its id instead, and then all of it.
 */
export const namespacesMigration: Migration = {
	version: 8,
	name: 'namespaces',
	script: `
		CREATE TABLE namespaces (
			id TEXT PRIMARY KEY,
			name TEXT NOT NULL,
			name_key TEXT NOT NULL UNIQUE,
			description TEXT,
			open_creation INTEGER NOT NULL,
			created_at TEXT NOT NULL,
			updated_at TEXT NOT NULL
		);

		CREATE TABLE namespace_memberships (
			namespace_id TEXT NOT NULL REFERENCES namespaces(id) ON DELETE CASCADE,
			user_id TEXT NOT NULL,
			role TEXT NOT NULL,
			PRIMARY KEY (namespace_id, user_id)
		);
		CREATE INDEX namespace_memberships_user_idx ON namespace_memberships (user_id);

		CREATE TABLE namespace_team_grants (
			namespace_id TEXT NOT NULL REFERENCES namespaces(id) ON DELETE CASCADE,
			team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
			role TEXT NOT NULL,
			PRIMARY KEY (namespace_id, team_id)
		);
		CREATE INDEX namespace_team_grants_team_idx ON namespace_team_grants (team_id);
		CREATE INDEX project_team_grants_team_idx ON project_team_grants (team_id);

		INSERT INTO namespaces (id, name, name_key, description, open_creation, created_at, updated_at)
		VALUES (
			'${defaultNamespaceId}', 'Default', 'default', NULL, 1,
			'${createdAt}', '${createdAt}'
		);

		ALTER TABLE projects ADD COLUMN namespace_id TEXT REFERENCES namespaces(id) ON DELETE RESTRICT;
		ALTER TABLE projects ADD COLUMN name_key TEXT NOT NULL DEFAULT '';
		UPDATE projects SET namespace_id = '${defaultNamespaceId}';

		${renameLaterDuplicates("' (' || CAST(ranked.copy_number AS TEXT) || ')'")}
		${renameLaterDuplicates("' (' || substr(projects.id, 1, 8) || ')'")}
		${renameLaterDuplicates("' (' || projects.id || ')'", 70)}
		UPDATE projects SET name_key = lower(trim(name));

		CREATE UNIQUE INDEX projects_namespace_name_idx ON projects (namespace_id, name_key);
	`,
};
