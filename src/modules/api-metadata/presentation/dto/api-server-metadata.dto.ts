import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** OpenAPI server DTO. */
export class ApiServerMetadataDto {
	@ApiProperty({ example: 'https://api.example.com' })
	readonly url!: string;

	@ApiPropertyOptional({ nullable: true })
	readonly description!: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	readonly variables!: OpenApiJsonObject | null;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawServer!: OpenApiJsonObject;
}
