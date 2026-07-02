import { ApiProperty } from '@nestjs/swagger';
import { IsArray } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Payload for replacing the root-level OpenAPI security requirement array. */
export class ReplaceGlobalSecurityDto {
	@ApiProperty({
		type: 'array',
		items: {
			type: 'object',
			additionalProperties: { type: 'array', items: { type: 'string' } },
		},
	})
	@IsArray()
	readonly requirements!: readonly OpenApiJsonObject[];
}
