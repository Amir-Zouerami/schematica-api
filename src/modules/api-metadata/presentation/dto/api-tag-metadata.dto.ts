import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** OpenAPI tag DTO. */
export class ApiTagMetadataDto {
	@ApiProperty({ example: 'Users' })
	readonly name!: string;

	@ApiPropertyOptional({ nullable: true })
	readonly description!: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	readonly externalDocs!: OpenApiJsonObject | null;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawTag!: OpenApiJsonObject;
}
