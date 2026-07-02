import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Payload for creating or replacing one operation Callback Object. */
export class UpsertApiOperationCallbackDto {
	@ApiProperty({ type: 'object', additionalProperties: true })
	@IsObject()
	readonly rawCallback!: OpenApiJsonObject;
}
