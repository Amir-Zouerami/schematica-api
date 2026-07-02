import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsObject, IsOptional, IsString } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Updates shared path-item fields while preserving operation children. */
export class UpdateApiPathItemDto {
	@ApiPropertyOptional({ example: 'User collection path', nullable: true })
	@IsOptional()
	@IsString()
	readonly summary?: string | null;

	@ApiPropertyOptional({ example: 'Shared metadata for user operations.', nullable: true })
	@IsOptional()
	@IsString()
	readonly description?: string | null;

	@ApiPropertyOptional({
		type: 'array',
		items: { type: 'object', additionalProperties: true },
		nullable: true,
	})
	@IsOptional()
	@IsArray()
	@IsObject({ each: true })
	readonly parameters?: OpenApiJsonObject[] | null;

	@ApiPropertyOptional({
		type: 'array',
		items: { type: 'object', additionalProperties: true },
		nullable: true,
	})
	@IsOptional()
	@IsArray()
	@IsObject({ each: true })
	readonly servers?: OpenApiJsonObject[] | null;
}
