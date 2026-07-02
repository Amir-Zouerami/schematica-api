import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Response DTO for one requestBody content media type. */
export class ApiRequestContentResponseDto {
	@ApiProperty({ example: 'application/json' })
	readonly mediaType!: string;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	readonly schema!: OpenApiJsonObject | null;

	@ApiProperty()
	readonly inlineExampleSet!: boolean;

	@ApiPropertyOptional({ description: 'Inline media-type example value.' })
	readonly inlineExample?: OpenApiJsonValue;

	@ApiProperty()
	readonly namedExampleCount!: number;

	@ApiProperty({ type: [String] })
	readonly encodingNames!: readonly string[];

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawMediaType!: OpenApiJsonObject;
}
