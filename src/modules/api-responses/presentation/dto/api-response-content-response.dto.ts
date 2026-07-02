import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Response content media-type DTO for schema/content editor panels. */
export class ApiResponseContentResponseDto {
	@ApiProperty({ example: 'application/json' })
	readonly mediaType!: string;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	readonly schema!: OpenApiJsonObject | null;

	@ApiProperty({ example: true })
	readonly inlineExampleSet!: boolean;

	@ApiPropertyOptional({ nullable: true })
	readonly inlineExample?: OpenApiJsonValue;

	@ApiProperty({ example: 2 })
	readonly namedExampleCount!: number;

	@ApiProperty({ type: [String], example: ['items'] })
	readonly encodingNames!: readonly string[];

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawMediaType!: OpenApiJsonObject;
}
