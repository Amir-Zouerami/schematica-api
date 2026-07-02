import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsObject, IsOptional, IsString } from 'class-validator';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Upsert DTO for an OpenAPI operation requestBody object. */
export class UpsertApiRequestBodyDto {
	@ApiPropertyOptional({ example: true, nullable: true })
	@IsOptional()
	@IsBoolean()
	readonly required?: boolean | null;

	@ApiPropertyOptional({ example: 'Payload used to create a user.', nullable: true })
	@IsOptional()
	@IsString()
	readonly description?: string | null;

	@ApiPropertyOptional({ example: 'application/json', nullable: true })
	@IsOptional()
	@IsString()
	readonly mediaType?: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly schema?: OpenApiJsonObject;

	@ApiPropertyOptional({ description: 'Example request body value.' })
	@IsOptional()
	readonly example?: OpenApiJsonValue;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawRequestBody?: OpenApiJsonObject;
}
