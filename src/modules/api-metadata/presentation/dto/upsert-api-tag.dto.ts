import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Payload for creating or replacing one document-level OpenAPI tag. */
export class UpsertApiTagDto {
	@ApiPropertyOptional({ nullable: true, example: 'User management operations.' })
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
