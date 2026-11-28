import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsObject, IsOptional, IsString } from 'class-validator';

const restoreModes = ['merge', 'replace'] as const;

/** Body DTO for validating or restoring a persistence snapshot. */
export class StateRestoreRequestDto {
	@ApiProperty({ type: 'object', additionalProperties: true })
	@IsObject()
	readonly snapshot!: Readonly<Record<string, unknown>>;

	@ApiPropertyOptional({ enum: restoreModes, default: 'merge' })
	@IsOptional()
	@IsEnum(restoreModes)
	readonly mode?: 'merge' | 'replace';

	@ApiPropertyOptional({ default: true })
	@IsOptional()
	@IsBoolean()
	readonly dryRun?: boolean;

	@ApiPropertyOptional({
		description: 'Required for non-dry-run restores. Must equal RESTORE_LOCAL_STATE.',
		example: 'RESTORE_LOCAL_STATE',
	})
	@IsOptional()
	@IsString()
	readonly confirmation?: string;
}
