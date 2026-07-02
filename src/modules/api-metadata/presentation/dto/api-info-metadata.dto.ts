import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** OpenAPI info object returned by metadata endpoints. */
export class ApiInfoMetadataDto {
	@ApiProperty({ example: 'Schematica API' })
	readonly title!: string;

	@ApiProperty({ example: '1.0.0' })
	readonly version!: string;

	@ApiPropertyOptional({ nullable: true })
	readonly description!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly termsOfService!: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	readonly contact!: OpenApiJsonObject | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	readonly license!: OpenApiJsonObject | null;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawInfo!: OpenApiJsonObject;
}
