import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Payload for creating or replacing one named OpenAPI security scheme. */
export class UpsertSecuritySchemeDto {
	@ApiPropertyOptional({ example: 'http' })
	@IsOptional()
	@IsString()
	readonly type?: string | null;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	readonly description?: string | null;

	@ApiProperty({
		type: 'object',
		additionalProperties: true,
		example: { type: 'http', scheme: 'bearer' },
	})
	@IsObject()
	readonly rawScheme!: OpenApiJsonObject;
}
