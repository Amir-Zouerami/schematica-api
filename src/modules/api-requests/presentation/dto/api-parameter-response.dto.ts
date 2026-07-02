import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { ApiParameterLocation } from '@/modules/api-requests/domain/types/api-parameter-location.type';

/** Response DTO for one operation parameter. */
export class ApiParameterResponseDto {
	@ApiProperty()
	readonly name!: string;

	@ApiProperty({ enum: ['query', 'header', 'path', 'cookie'] })
	readonly location!: ApiParameterLocation;

	@ApiProperty()
	readonly required!: boolean;

	@ApiPropertyOptional({ nullable: true })
	readonly description!: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	readonly schema!: OpenApiJsonObject | null;

	@ApiProperty({ type: [String] })
	readonly exampleNames!: readonly string[];

	@ApiProperty({ type: [String] })
	readonly contentMediaTypes!: readonly string[];

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawParameter!: OpenApiJsonObject;
}
