import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Upsert DTO for one requestBody Encoding Object. */
export class UpsertApiRequestEncodingDto {
	@ApiProperty({ type: 'object', additionalProperties: true })
	@IsObject()
	readonly rawEncoding!: OpenApiJsonObject;
}
