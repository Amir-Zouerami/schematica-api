import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Payload for creating or replacing one response header or link object. */
export class UpsertApiResponseObjectDto {
	@ApiProperty({ type: 'object', additionalProperties: true })
	@IsObject()
	readonly rawObject!: OpenApiJsonObject;
}
