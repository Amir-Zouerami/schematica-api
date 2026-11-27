import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { apiOperationMethods } from '@/modules/api-operations/domain/types/api-operation-method.type';

/**
 * Operation response DTO for editor screens. It includes both normalized metadata and raw operation
 * JSON so the frontend can edit advanced OpenAPI fields incrementally without lossy conversions.
 */
export class ApiOperationResponseDto {
	@ApiProperty({ example: '/users/{userId}' })
	path!: string;

	@ApiProperty({ enum: apiOperationMethods, example: 'get' })
	method!: string;

	@ApiPropertyOptional({ example: 'getUser' })
	operationId!: string | null;

	@ApiPropertyOptional({ example: 'Get a user' })
	summary!: string | null;

	@ApiPropertyOptional({ example: 'Returns a user by id.' })
	description!: string | null;

	@ApiProperty({ type: [String], example: ['Users'] })
	tags!: string[];

	@ApiProperty({ example: false })
	deprecated!: boolean;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	externalDocs!: OpenApiJsonObject | null;

	@ApiPropertyOptional({
		type: 'array',
		items: { type: 'object', additionalProperties: true },
		nullable: true,
	})
	security!: OpenApiJsonObject[] | null;

	@ApiPropertyOptional({
		type: 'array',
		items: { type: 'object', additionalProperties: true },
		nullable: true,
	})
	servers!: OpenApiJsonObject[] | null;

	@ApiProperty({ example: false })
	hasRequestBody!: boolean;

	@ApiProperty({ type: [String], example: ['onEvent'] })
	callbackNames!: string[];

	@ApiProperty({ type: [String], example: ['200', '404'] })
	responseStatusCodes!: string[];

	@ApiProperty({ type: 'object', additionalProperties: true })
	rawOperation!: OpenApiJsonObject;
}
