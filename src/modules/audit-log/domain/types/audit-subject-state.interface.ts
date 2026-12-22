import type { EntityId } from '@/shared/domain/types/entity-id.type';

export const auditSubjectTypes = [
	'project',
	'team',
	'namespace',
	'user',
	'project_invitation',
	'import_job',
	'export_job',
	'api_document',
	'api_operation',
	'api_response',
	'api_component_schema',
	'api_component_example',
	'api_component_object',
	'api_environment',
	'collaboration_lock',
	'comment_thread',
	'instance',
] as const;

export type AuditSubjectType = (typeof auditSubjectTypes)[number];

/**
 * Resource affected by an audit event. Subject IDs are optional because some events describe a
 * project-wide state change rather than a newly created child entity.
 */
export interface AuditSubjectState {
	readonly type: AuditSubjectType;
	readonly id?: EntityId;
}
