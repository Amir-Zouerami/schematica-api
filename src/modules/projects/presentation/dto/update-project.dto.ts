import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray } from 'class-validator';
import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { ValidateNested } from 'class-validator';

import { ProjectLinkDto } from './project-link.dto';
import { UpdateProjectValidationSettingsDto } from './update-project-validation-settings.dto';

/**
 * HTTP payload for partial project edits. An omitted property means no change; an empty description
 * is normalized by the domain layer into a cleared description.
 */
export class UpdateProjectDto {
	@ApiPropertyOptional({ format: 'uuid', description: 'Move the project to this namespace.' })
	@IsOptional()
	@IsUUID('4')
	readonly namespaceId?: string;

	@ApiPropertyOptional({ example: 'Payments API', maxLength: 120 })
	@IsOptional()
	@IsString()
	@MinLength(1)
	@MaxLength(120)
	readonly name?: string;

	@ApiPropertyOptional({ example: 'Updated project description.', maxLength: 1_000 })
	@IsOptional()
	@IsString()
	@MaxLength(1_000)
	readonly description?: string;

	@ApiPropertyOptional({ type: UpdateProjectValidationSettingsDto })
	@IsOptional()
	@ValidateNested()
	@Type(() => UpdateProjectValidationSettingsDto)
	readonly validation?: UpdateProjectValidationSettingsDto;

	@ApiPropertyOptional({ type: [ProjectLinkDto] })
	@IsOptional()
	@IsArray()
	@ArrayMaxSize(20)
	@ValidateNested({ each: true })
	@Type(() => ProjectLinkDto)
	readonly links?: ProjectLinkDto[];
}
