import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsObject, IsOptional } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Body DTO for creating or replacing one property inside a component schema. */
export class UpsertApiComponentSchemaPropertyDto {
	@ApiProperty({ type: 'object', additionalProperties: true })
	@IsObject()
	readonly rawSchema!: OpenApiJsonObject;

	@ApiPropertyOptional({ example: true, nullable: true })
	@IsOptional()
	@IsBoolean()
	readonly required?: boolean | null;
}
