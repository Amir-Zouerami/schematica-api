import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Actor snapshot returned with audit events. */
export class AuditActorDto {
	@ApiProperty({ enum: ['anonymous', 'system', 'user'] })
	readonly type!: 'anonymous' | 'system' | 'user';

	@ApiPropertyOptional({ format: 'uuid' })
	readonly id?: string;

	@ApiPropertyOptional()
	readonly displayName?: string;
}
