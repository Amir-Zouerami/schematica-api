import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Operation-level Server Object response. */
export class ApiOperationServerResponseDto {
	@ApiProperty({ example: '/orders/{orderId}' })
	readonly path!: string;

	@ApiProperty({ example: 'post' })
	readonly method!: string;

	@ApiProperty({ example: 'https://api.example.com/v1' })
	readonly url!: string;

	@ApiPropertyOptional({ nullable: true })
	readonly description!: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	readonly variables!: OpenApiJsonObject | null;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawServer!: OpenApiJsonObject;
}
