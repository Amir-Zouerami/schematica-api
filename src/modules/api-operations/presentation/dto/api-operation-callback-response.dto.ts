import { ApiProperty } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Operation-level Callback Object response. */
export class ApiOperationCallbackResponseDto {
	@ApiProperty({ example: '/orders/{orderId}' })
	readonly path!: string;

	@ApiProperty({ example: 'post' })
	readonly method!: string;

	@ApiProperty({ example: '{$request.body#/callbackUrl}' })
	readonly name!: string;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawCallback!: OpenApiJsonObject;
}
