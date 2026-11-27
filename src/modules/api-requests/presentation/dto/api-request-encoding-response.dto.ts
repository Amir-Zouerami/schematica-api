import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';

/** Response DTO for one OpenAPI Encoding Object under requestBody content. */
export class ApiRequestEncodingResponseDto {
	@ApiProperty({ example: '/users' })
	readonly path!: string;

	@ApiProperty({ enum: [...openApiMethods] })
	readonly method!: ApiOperationMethod;

	@ApiProperty({ example: 'multipart/form-data' })
	readonly mediaType!: string;

	@ApiProperty({ example: 'avatar' })
	readonly propertyName!: string;

	@ApiPropertyOptional({ example: 'image/png', nullable: true })
	readonly contentType!: string | null;

	@ApiProperty({ type: [String] })
	readonly headerNames!: readonly string[];

	@ApiPropertyOptional({ example: 'form', nullable: true })
	readonly style!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly explode!: boolean | null;

	@ApiPropertyOptional({ nullable: true })
	readonly allowReserved!: boolean | null;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawEncoding!: OpenApiJsonObject;
}
