import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString } from 'class-validator';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Payload for creating or replacing one response content media type. */
export class UpsertApiResponseContentDto {
	@ApiProperty({ example: 'application/json' })
	@IsString()
	readonly mediaType!: string;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	@IsOptional()
	@IsObject()
	readonly schema?: OpenApiJsonObject | null;

	@ApiPropertyOptional({ description: 'Inline media-type example value.' })
	@IsOptional()
	readonly example?: OpenApiJsonValue;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawMediaType?: OpenApiJsonObject;
}
