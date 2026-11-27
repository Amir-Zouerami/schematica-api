import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { ApiRequestContentResponseDto } from './api-request-content-response.dto';

/** Response DTO for one operation requestBody object. */
export class ApiRequestBodyResponseDto {
	@ApiProperty()
	readonly required!: boolean;

	@ApiPropertyOptional({ nullable: true })
	readonly description!: string | null;

	@ApiProperty({ type: [String] })
	readonly contentMediaTypes!: readonly string[];

	@ApiProperty({ type: [ApiRequestContentResponseDto] })
	readonly content!: readonly ApiRequestContentResponseDto[];

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawRequestBody!: OpenApiJsonObject;
}
