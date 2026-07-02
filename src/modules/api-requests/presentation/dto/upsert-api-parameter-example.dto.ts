import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString } from 'class-validator';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Upsert DTO for one named Example Object under an operation parameter. */
export class UpsertApiParameterExampleDto {
	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	readonly summary?: string | null;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	readonly description?: string | null;

	@ApiPropertyOptional()
	@IsOptional()
	readonly value?: OpenApiJsonValue;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	readonly externalValue?: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawExample?: OpenApiJsonObject;
}
