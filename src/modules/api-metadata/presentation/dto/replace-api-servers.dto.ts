import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsObject, IsOptional, IsString, MinLength } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** One server item in a full OpenAPI servers replacement. */
export class ApiServerWriteDto {
	@ApiProperty({ example: 'https://api.example.com' })
	@IsString()
	@MinLength(1)
	readonly url!: string;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	readonly description?: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	@IsOptional()
	@IsObject()
	readonly variables?: OpenApiJsonObject | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawServer?: OpenApiJsonObject;
}

/** Payload for replacing the OpenAPI servers array. */
export class ReplaceApiServersDto {
	@ApiProperty({ type: [ApiServerWriteDto] })
	@IsArray()
	readonly servers!: readonly ApiServerWriteDto[];
}
