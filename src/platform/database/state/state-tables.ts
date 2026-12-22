export type StateColumnKind = 'text' | 'integer';

export interface StateColumn {
	readonly name: string;
	readonly kind: StateColumnKind;
	readonly nullable: boolean;
	/** Text holding JSON that integrity checks must be able to parse. */
	readonly json: boolean;
}

export interface StateTable {
	readonly name: string;
	readonly primaryKey: readonly string[];
	readonly columns: readonly StateColumn[];
}

const text = (name: string): StateColumn => ({ name, kind: 'text', nullable: false, json: false });
const optionalText = (name: string): StateColumn => ({
	name,
	kind: 'text',
	nullable: true,
	json: false,
});
const integer = (name: string): StateColumn => ({
	name,
	kind: 'integer',
	nullable: false,
	json: false,
});
const json = (name: string): StateColumn => ({ name, kind: 'text', nullable: false, json: true });

const documentSummary = [
	text('title'),
	text('version'),
	text('openapi_version'),
	integer('path_count'),
	integer('operation_count'),
	integer('schema_count'),
];

const resourceColumns = [
	text('resource_kind'),
	text('resource_key'),
	optionalText('resource_label'),
	optionalText('resource_entity_id'),
	optionalText('resource_path'),
	optionalText('resource_method'),
	optionalText('resource_status_code'),
	optionalText('resource_media_type'),
	optionalText('resource_name'),
];

/**
 * Every table that holds user data, listed so a table always comes after the tables it references.
 * Backup, restore and integrity checks walk this list; a test keeps it in step with the real schema,
 * so adding a table without registering it fails the build instead of silently escaping backups.
 */
export const stateTables: readonly StateTable[] = [
	{
		name: 'auth_users',
		primaryKey: ['id'],
		columns: [
			text('id'),
			text('email'),
			text('display_name'),
			text('password_hash'),
			text('password_salt'),
			text('status'),
			optionalText('system_role'),
			text('created_at'),
			text('updated_at'),
			optionalText('last_login_at'),
			optionalText('picture_key'),
			optionalText('picture_type'),
			optionalText('email_verified_at'),
		],
	},
	{
		name: 'auth_identities',
		primaryKey: ['provider', 'subject'],
		columns: [text('provider'), text('subject'), text('user_id'), text('created_at')],
	},
	{
		name: 'instance_settings',
		primaryKey: ['id'],
		columns: [
			text('id'),
			integer('password_sign_up'),
			integer('external_sign_up'),
			text('updated_at'),
		],
	},
	{
		name: 'teams',
		primaryKey: ['id'],
		columns: [
			text('id'),
			text('name'),
			text('name_key'),
			text('created_at'),
			text('updated_at'),
		],
	},
	{
		name: 'team_members',
		primaryKey: ['team_id', 'user_id'],
		columns: [text('team_id'), text('user_id')],
	},
	{
		name: 'auth_sessions',
		primaryKey: ['id'],
		columns: [
			text('id'),
			text('user_id'),
			text('token_hash'),
			text('created_at'),
			text('expires_at'),
			text('last_used_at'),
			optionalText('revoked_at'),
		],
	},
	{
		name: 'auth_api_tokens',
		primaryKey: ['id'],
		columns: [
			text('id'),
			text('user_id'),
			text('name'),
			text('token_hash'),
			text('created_at'),
			optionalText('expires_at'),
			optionalText('last_used_at'),
			optionalText('revoked_at'),
		],
	},
	{
		name: 'namespaces',
		primaryKey: ['id'],
		columns: [
			text('id'),
			text('name'),
			text('name_key'),
			optionalText('description'),
			integer('open_creation'),
			text('created_at'),
			text('updated_at'),
		],
	},
	{
		name: 'namespace_memberships',
		primaryKey: ['namespace_id', 'user_id'],
		columns: [text('namespace_id'), text('user_id'), text('role')],
	},
	{
		name: 'namespace_team_grants',
		primaryKey: ['namespace_id', 'team_id'],
		columns: [text('namespace_id'), text('team_id'), text('role')],
	},
	{
		name: 'projects',
		primaryKey: ['id'],
		columns: [
			text('id'),
			text('name'),
			optionalText('description'),
			text('lint_policy'),
			text('created_at'),
			text('updated_at'),
			optionalText('namespace_id'),
			text('name_key'),
		],
	},
	{
		name: 'project_memberships',
		primaryKey: ['project_id', 'user_id'],
		columns: [
			text('project_id'),
			text('user_id'),
			text('role'),
			text('created_at'),
			text('updated_at'),
		],
	},
	{
		name: 'project_team_grants',
		primaryKey: ['project_id', 'team_id'],
		columns: [text('project_id'), text('team_id'), text('role')],
	},
	{
		name: 'project_denials',
		primaryKey: ['project_id', 'user_id'],
		columns: [text('project_id'), text('user_id')],
	},
	{
		name: 'project_links',
		primaryKey: ['project_id', 'position'],
		columns: [text('project_id'), integer('position'), text('name'), text('url')],
	},
	{
		name: 'project_invitations',
		primaryKey: ['id'],
		columns: [
			text('id'),
			text('project_id'),
			text('email'),
			text('role'),
			text('status'),
			text('inviter_user_id'),
			text('inviter_display_name'),
			optionalText('inviter_email'),
			optionalText('accepted_by_user_id'),
			text('expires_at'),
			text('created_at'),
			text('updated_at'),
			optionalText('accepted_at'),
			optionalText('revoked_at'),
		],
	},
	{
		name: 'api_documents',
		primaryKey: ['project_id'],
		columns: [
			text('project_id'),
			text('source_import_job_id'),
			integer('revision'),
			...documentSummary,
			json('document'),
			text('imported_at'),
			text('updated_at'),
		],
	},
	{
		name: 'api_document_revisions',
		primaryKey: ['project_id', 'revision'],
		columns: [
			text('project_id'),
			integer('revision'),
			text('source_import_job_id'),
			...documentSummary,
			json('document'),
			text('created_at'),
		],
	},
	{
		name: 'api_environments',
		primaryKey: ['id'],
		columns: [
			text('id'),
			text('project_id'),
			text('name'),
			text('name_key'),
			optionalText('description'),
			text('created_at'),
			text('updated_at'),
		],
	},
	{
		name: 'api_environment_variables',
		primaryKey: ['environment_id', 'position'],
		columns: [
			text('environment_id'),
			integer('position'),
			text('key'),
			text('value'),
			integer('enabled'),
			integer('secret'),
			optionalText('description'),
		],
	},
	{
		name: 'import_jobs',
		primaryKey: ['id'],
		columns: [
			text('id'),
			text('project_id'),
			text('source_format'),
			text('status'),
			...documentSummary,
			json('document'),
			json('warnings'),
			text('created_at'),
			optionalText('applied_at'),
			json('environments'),
		],
	},
	{
		name: 'export_jobs',
		primaryKey: ['id'],
		columns: [
			text('id'),
			text('project_id'),
			text('actor_user_id'),
			text('status'),
			text('format'),
			text('file_name'),
			text('content_type'),
			text('content'),
			json('warnings'),
			text('title'),
			text('version'),
			integer('operation_count'),
			text('generated_at'),
			integer('source_document_revision'),
			text('source_document_etag'),
			text('created_at'),
			integer('contains_environment'),
		],
	},
	{
		name: 'comment_threads',
		primaryKey: ['id'],
		columns: [
			text('id'),
			text('project_id'),
			...resourceColumns,
			text('author_user_id'),
			text('author_display_name'),
			optionalText('author_email'),
			text('body'),
			integer('resolved'),
			optionalText('resolved_by_user_id'),
			optionalText('resolved_by_display_name'),
			optionalText('resolved_by_email'),
			optionalText('resolved_at'),
			text('created_at'),
			text('updated_at'),
		],
	},
	{
		name: 'project_notifications',
		primaryKey: ['id'],
		columns: [
			text('id'),
			text('project_id'),
			text('recipient_user_id'),
			text('kind'),
			text('actor_user_id'),
			text('actor_display_name'),
			optionalText('actor_email'),
			text('subject_type'),
			text('subject_id'),
			...resourceColumns,
			text('title'),
			text('body'),
			optionalText('read_at'),
			text('created_at'),
			text('updated_at'),
		],
	},
	{
		name: 'audit_events',
		primaryKey: ['id'],
		columns: [
			text('id'),
			optionalText('project_id'),
			text('action'),
			text('actor_type'),
			optionalText('actor_id'),
			optionalText('actor_display_name'),
			text('subject_type'),
			optionalText('subject_id'),
			text('summary'),
			json('metadata'),
			text('occurred_at'),
		],
	},
	{
		name: 'collaboration_presences',
		primaryKey: ['project_id', 'user_id'],
		columns: [
			text('project_id'),
			text('user_id'),
			json('state'),
			text('last_seen_at'),
			text('expires_at'),
		],
	},
	{
		name: 'collaboration_locks',
		primaryKey: ['id'],
		columns: [
			text('id'),
			text('project_id'),
			text('resource_key'),
			json('state'),
			text('created_at'),
			text('expires_at'),
		],
	},
	{
		name: 'auth_attempts',
		primaryKey: ['bucket'],
		columns: [text('bucket'), integer('attempts'), text('expires_at')],
	},
	{
		name: 'auth_email_verifications',
		primaryKey: ['user_id'],
		columns: [text('user_id'), text('token_hash'), text('expires_at')],
	},
];

const tablesByName = new Map(stateTables.map((table) => [table.name, table]));

export function findStateTable(name: string): StateTable | undefined {
	return tablesByName.get(name);
}
