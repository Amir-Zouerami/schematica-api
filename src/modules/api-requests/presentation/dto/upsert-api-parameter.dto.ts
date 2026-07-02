import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsObject, IsOptional, IsString } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { ApiParameterLocation } from '@/modules/api-requests/domain/types/api-parameter-location.type';

/** Upsert DTO for one OpenAPI operation parameter. */
export class UpsertApiParameterDto {
	@ApiProperty({ example: 'id' })
	@IsString()
	readonly name!: string;

	@ApiProperty({ enum: ['query', 'header', 'path', 'cookie'] })
	@IsIn(['query', 'header', 'path', 'cookie'])
	readonly location!: ApiParameterLocation;

	@ApiPropertyOptional({ example: true, nullable: true })
	@IsOptional()
	@IsBoolean()
	readonly required?: boolean | null;

	@ApiPropertyOptional({ example: 'User identifier.', nullable: true })
	@IsOptional()
	@IsString()
	readonly description?: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly schema?: OpenApiJsonObject;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawParameter?: OpenApiJsonObject;
}
