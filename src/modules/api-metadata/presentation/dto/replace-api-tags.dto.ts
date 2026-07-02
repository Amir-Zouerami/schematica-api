import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsObject, IsOptional, IsString, MinLength } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** One tag item in a full OpenAPI tags replacement. */
export class ApiTagWriteDto {
	@ApiProperty({ example: 'Users' })
	@IsString()
	@MinLength(1)
	readonly name!: string;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	readonly description?: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	@IsOptional()
	@IsObject()
	readonly externalDocs?: OpenApiJsonObject | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawTag?: OpenApiJsonObject;
}

/** Payload for replacing the OpenAPI tags array. */
export class ReplaceApiTagsDto {
	@ApiProperty({ type: [ApiTagWriteDto] })
	@IsArray()
	readonly tags!: readonly ApiTagWriteDto[];
}
