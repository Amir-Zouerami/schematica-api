import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** OpenAPI security scheme DTO. */
export class ApiSecuritySchemeMetadataDto {
	@ApiProperty({ example: 'BearerAuth' })
	readonly name!: string;

	@ApiPropertyOptional({ nullable: true, example: 'http' })
	readonly type!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly description!: string | null;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawScheme!: OpenApiJsonObject;
}
