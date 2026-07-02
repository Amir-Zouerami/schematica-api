import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { AuditSubjectState } from '@/modules/audit-log/domain/types/audit-subject-state.interface';

const auditSubjectTypes = [
	'project',
	'project_invitation',
	'import_job',
	'api_document',
	'api_operation',
	'api_response',
	'api_component_schema',
	'api_environment',
	'collaboration_lock',
	'comment_thread',
] as const satisfies readonly AuditSubjectState['type'][];

/** Resource affected by an audit event. */
export class AuditSubjectDto {
	@ApiProperty({ enum: auditSubjectTypes })
	readonly type!: AuditSubjectState['type'];

	@ApiPropertyOptional({ format: 'uuid' })
	readonly id?: string;
}
