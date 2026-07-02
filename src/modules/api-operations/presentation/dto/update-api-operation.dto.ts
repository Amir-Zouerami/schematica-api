import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsObject, IsOptional, IsString } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/**
 * Update-operation DTO. Null values intentionally clear optional OpenAPI metadata; undefined values
 * keep existing fields unchanged.
 */
export class UpdateApiOperationDto {
	@ApiPropertyOptional({ example: 'getUser', nullable: true })
	@IsOptional()
	@IsString()
	operationId?: string | null;

	@ApiPropertyOptional({ example: 'Get a user', nullable: true })
	@IsOptional()
	@IsString()
	summary?: string | null;

	@ApiPropertyOptional({ example: 'Returns a user by id.', nullable: true })
	@IsOptional()
	@IsString()
	description?: string | null;

	@ApiPropertyOptional({ type: [String], nullable: true, example: ['Users'] })
	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	tags?: string[] | null;

	@ApiPropertyOptional({ example: true })
	@IsOptional()
	@IsBoolean()
	deprecated?: boolean | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	@IsOptional()
	@IsObject()
	externalDocs?: OpenApiJsonObject | null;

	@ApiPropertyOptional({
		type: 'array',
		items: { type: 'object', additionalProperties: true },
		nullable: true,
	})
	@IsOptional()
	@IsArray()
	@IsObject({ each: true })
	security?: OpenApiJsonObject[] | null;

	@ApiPropertyOptional({
		type: 'array',
		items: { type: 'object', additionalProperties: true },
		nullable: true,
	})
	@IsOptional()
	@IsArray()
	@IsObject({ each: true })
	servers?: OpenApiJsonObject[] | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	rawOperation?: OpenApiJsonObject;
}
