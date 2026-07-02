import { Type } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { CollaborationResourceDto } from './collaboration-resource.dto';

const presenceStatuses = ['viewing', 'editing', 'idle'] as const;

/** Presence heartbeat payload. */
export class HeartbeatPresenceDto {
	@ApiProperty({ enum: presenceStatuses, default: 'viewing' })
	@IsIn(presenceStatuses)
	readonly status!: 'viewing' | 'editing' | 'idle';

	@ApiPropertyOptional({ type: CollaborationResourceDto, nullable: true })
	@IsOptional()
	@ValidateNested()
	@Type(() => CollaborationResourceDto)
	readonly resource?: CollaborationResourceDto | null;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(200)
	readonly clientId?: string | null;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(200)
	readonly connectionId?: string | null;
}
