import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, IsString, MaxLength, MinLength, ValidateNested } from 'class-validator';

import { ProjectValidationSettingsDto } from './project-validation-settings.dto';

/**
 * HTTP payload for project creation. Validation here protects the transport edge; domain invariants
 * still run inside the Project aggregate to protect non-HTTP callers such as import jobs.
 */
export class CreateProjectDto {
	@ApiProperty({ example: 'Payments API', maxLength: 120 })
	@IsString()
	@MinLength(1)
	@MaxLength(120)
	readonly name!: string;

	@ApiPropertyOptional({ example: 'Public and internal payment endpoints.', maxLength: 1_000 })
	@IsOptional()
	@IsString()
	@MaxLength(1_000)
	readonly description?: string;

	@ApiPropertyOptional({ type: ProjectValidationSettingsDto })
	@IsOptional()
	@ValidateNested()
	@Type(() => ProjectValidationSettingsDto)
	readonly validation?: ProjectValidationSettingsDto;
}
