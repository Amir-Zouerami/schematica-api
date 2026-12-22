import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray } from 'class-validator';
import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { ValidateNested } from 'class-validator';

import { ProjectLinkDto } from './project-link.dto';
import { ProjectValidationSettingsDto } from './project-validation-settings.dto';

/**
 * HTTP payload for project creation. Validation here protects the transport edge; domain invariants
 * still run inside the Project aggregate to protect non-HTTP callers such as import jobs.
 */
export class CreateProjectDto {
	@ApiProperty({ format: 'uuid', description: 'The namespace to file the project in.' })
	@IsUUID('4')
	readonly namespaceId!: string;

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

	@ApiPropertyOptional({ type: [ProjectLinkDto] })
	@IsOptional()
	@IsArray()
	@ArrayMaxSize(20)
	@ValidateNested({ each: true })
	@Type(() => ProjectLinkDto)
	readonly links?: ProjectLinkDto[];
}
