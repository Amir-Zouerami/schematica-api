import { ApiProperty } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { ApiResponseObjectKind } from '@/modules/api-responses/domain/types/api-response-object-kind.type';

/** Response header or link object read model. */
export class ApiResponseObjectResponseDto {
	@ApiProperty({ example: '/users/{userId}' })
	readonly path!: string;

	@ApiProperty({ example: 'get' })
	readonly method!: string;

	@ApiProperty({ example: '200' })
	readonly statusCode!: string;

	@ApiProperty({ enum: ['headers', 'links'] })
	readonly kind!: ApiResponseObjectKind;

	@ApiProperty({ example: 'X-RateLimit-Remaining' })
	readonly name!: string;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawObject!: OpenApiJsonObject;
}
