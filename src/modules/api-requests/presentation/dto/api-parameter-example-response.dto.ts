import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiParameterLocation } from '@/modules/api-requests/domain/types/api-parameter-location.type';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';

/** Response DTO for one named Example Object under an operation parameter. */
export class ApiParameterExampleResponseDto {
	@ApiProperty({ example: '/users' })
	readonly path!: string;

	@ApiProperty({ enum: [...openApiMethods] })
	readonly method!: ApiOperationMethod;

	@ApiProperty({ example: 'filter' })
	readonly parameterName!: string;

	@ApiProperty({ enum: ['query', 'header', 'path', 'cookie'] })
	readonly location!: ApiParameterLocation;

	@ApiProperty({ example: 'persian-filter' })
	readonly name!: string;

	@ApiPropertyOptional({ nullable: true })
	readonly summary!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly description!: string | null;

	@ApiPropertyOptional()
	readonly value?: OpenApiJsonValue;

	@ApiPropertyOptional({ nullable: true })
	readonly externalValue!: string | null;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawExample!: OpenApiJsonObject;
}
