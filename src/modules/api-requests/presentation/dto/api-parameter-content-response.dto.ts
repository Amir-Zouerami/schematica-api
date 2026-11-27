import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiParameterLocation } from '@/modules/api-requests/domain/types/api-parameter-location.type';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';

/** Response DTO for one parameter content Media Type Object. */
export class ApiParameterContentResponseDto {
	@ApiProperty({ example: '/users' })
	readonly path!: string;

	@ApiProperty({ enum: [...openApiMethods] })
	readonly method!: ApiOperationMethod;

	@ApiProperty({ example: 'filter' })
	readonly parameterName!: string;

	@ApiProperty({ enum: ['query', 'header', 'path', 'cookie'] })
	readonly location!: ApiParameterLocation;

	@ApiProperty({ example: 'application/json' })
	readonly mediaType!: string;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	readonly schema!: OpenApiJsonObject | null;

	@ApiProperty()
	readonly inlineExampleSet!: boolean;

	@ApiPropertyOptional()
	readonly inlineExample?: OpenApiJsonValue;

	@ApiProperty({ example: 2 })
	readonly namedExampleCount!: number;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawMediaType!: OpenApiJsonObject;
}
