import { ApiProperty } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { ApiResponseContentResponseDto } from './api-response-content-response.dto';

/** Response object read model for one operation/status code. */
export class ApiResponseDetailResponseDto {
	@ApiProperty({ example: '/users/{userId}' })
	readonly path!: string;

	@ApiProperty({ example: 'get' })
	readonly method!: string;

	@ApiProperty({ example: '404' })
	readonly statusCode!: string;

	@ApiProperty({ example: 'User was not found.' })
	readonly description!: string;

	@ApiProperty({ type: [String], example: ['Retry-After'] })
	readonly headerNames!: readonly string[];

	@ApiProperty({ type: [String], example: ['nextPage'] })
	readonly linkNames!: readonly string[];

	@ApiProperty({ type: [String], example: ['application/json'] })
	readonly mediaTypes!: readonly string[];

	@ApiProperty({ type: [ApiResponseContentResponseDto] })
	readonly content!: readonly ApiResponseContentResponseDto[];

	@ApiProperty({ example: 2 })
	readonly exampleCount!: number;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawResponse!: OpenApiJsonObject;
}
