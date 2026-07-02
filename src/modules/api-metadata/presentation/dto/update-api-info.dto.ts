import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString, MinLength } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Payload for replacing the document-level OpenAPI info object. */
export class UpdateApiInfoDto {
	@ApiProperty({ example: 'Schematica API' })
	@IsString()
	@MinLength(1)
	readonly title!: string;

	@ApiProperty({ example: '1.0.0' })
	@IsString()
	@MinLength(1)
	readonly version!: string;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	readonly description?: string | null;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	readonly termsOfService?: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	@IsOptional()
	@IsObject()
	readonly contact?: OpenApiJsonObject | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	@IsOptional()
	@IsObject()
	readonly license?: OpenApiJsonObject | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawInfo?: OpenApiJsonObject;
}
