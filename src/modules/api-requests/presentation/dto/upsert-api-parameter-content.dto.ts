import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional } from 'class-validator';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Upsert DTO for one Media Type Object under an operation parameter content map. */
export class UpsertApiParameterContentDto {
	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly schema?: OpenApiJsonObject;

	@ApiPropertyOptional()
	@IsOptional()
	readonly example?: OpenApiJsonValue;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawMediaType?: OpenApiJsonObject;
}
