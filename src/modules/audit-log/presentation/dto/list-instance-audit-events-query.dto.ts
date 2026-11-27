import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { type AuditAction, auditActions } from '@/modules/audit-log/domain/types/audit-action.type';

import { ListAuditEventsQueryDto } from './list-audit-events-query.dto';

export class ListInstanceAuditEventsQueryDto extends ListAuditEventsQueryDto {
	@ApiPropertyOptional()
	@IsOptional()
	@IsString()
	@MaxLength(64)
	readonly actorId?: string;

	@ApiPropertyOptional({ enum: auditActions })
	@IsOptional()
	@IsIn(auditActions)
	readonly action?: AuditAction;

	@ApiPropertyOptional()
	@IsOptional()
	@IsString()
	@MaxLength(64)
	readonly targetId?: string;
}
