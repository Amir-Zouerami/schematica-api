import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Upsert DTO for one root-level OpenAPI Server Object. */
export class UpsertApiServerDto {
	@ApiPropertyOptional({ example: 'سرور اصلی' })
	@IsOptional()
	@IsString()
	readonly description?: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly variables?: OpenApiJsonObject | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawServer?: OpenApiJsonObject;
}
