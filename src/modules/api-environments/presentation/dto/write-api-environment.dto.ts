import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
	ArrayMaxSize,
	IsArray,
	IsOptional,
	IsString,
	MaxLength,
	MinLength,
	ValidateNested,
} from 'class-validator';

import { ApiEnvironmentVariableDto } from './api-environment-variable.dto';

/** Create/update payload for API environments. */
export class WriteApiEnvironmentDto {
	@ApiProperty({ example: 'Production' })
	@IsString()
	@MinLength(1)
	@MaxLength(120)
	readonly name!: string;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(1000)
	readonly description?: string | null;

	@ApiPropertyOptional({ type: [ApiEnvironmentVariableDto] })
	@IsOptional()
	@IsArray()
	@ArrayMaxSize(200)
	@ValidateNested({ each: true })
	@Type(() => ApiEnvironmentVariableDto)
	readonly variables?: readonly ApiEnvironmentVariableDto[];
}
