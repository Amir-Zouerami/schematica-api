import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { auditActions } from '@/modules/audit-log/domain/types/audit-action.type';
import { AuditActorDto } from '@/modules/audit-log/presentation/dto/audit-actor.dto';
import { AuditSubjectDto } from '@/modules/audit-log/presentation/dto/audit-subject.dto';

import { ProjectActivityCommentContextDto } from './project-activity-comment-context.dto';

/** Project activity item returned to dashboard/editor timelines. */
export class ProjectActivityItemResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty({ enum: ['audit_event'] })
	readonly source!: 'audit_event';

	@ApiProperty({ enum: auditActions })
	readonly action!: (typeof auditActions)[number];

	@ApiProperty({ type: AuditActorDto })
	readonly actor!: AuditActorDto;

	@ApiProperty({ type: AuditSubjectDto })
	readonly subject!: AuditSubjectDto;

	@ApiProperty()
	readonly summary!: string;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly metadata!: Readonly<Record<string, unknown>>;

	@ApiProperty({ format: 'date-time' })
	readonly occurredAt!: string;

	@ApiPropertyOptional({ type: ProjectActivityCommentContextDto })
	readonly commentContext?: ProjectActivityCommentContextDto;
}
