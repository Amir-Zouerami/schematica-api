import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';

import { CollaborationResourceDto } from './collaboration-resource.dto';

/** Acquire collaboration lock payload. */
export class AcquireCollaborationLockDto {
	@ApiProperty({ type: CollaborationResourceDto })
	@ValidateNested()
	@Type(() => CollaborationResourceDto)
	readonly resource!: CollaborationResourceDto;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(500)
	readonly reason?: string | null;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(200)
	readonly clientId?: string | null;
}
