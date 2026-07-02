import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString } from 'class-validator';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Payload for creating or replacing one requestBody content media type. */
export class UpsertApiRequestBodyContentDto {
	@ApiProperty({ example: 'application/json' })
	@IsString()
	readonly mediaType!: string;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	@IsOptional()
	@IsObject()
	readonly schema?: OpenApiJsonObject | null;

	@ApiPropertyOptional({ description: 'Inline request body example value.' })
	@IsOptional()
	readonly example?: OpenApiJsonValue;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawMediaType?: OpenApiJsonObject;
}
