import { ApiProperty } from '@nestjs/swagger';

import { auditActions } from '@/modules/audit-log/domain/types/audit-action.type';

import { AuditActorDto } from './audit-actor.dto';
import { AuditSubjectDto } from './audit-subject.dto';

/** Audit event response DTO. */
export class AuditEventResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty({ format: 'uuid', nullable: true })
	readonly projectId!: string | null;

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
}
