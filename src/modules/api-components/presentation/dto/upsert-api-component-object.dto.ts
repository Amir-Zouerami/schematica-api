import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Upsert DTO for one reusable OpenAPI parameter/header/requestBody/response component. */
export class UpsertApiComponentObjectDto {
	@ApiProperty({
		type: 'object',
		additionalProperties: true,
		description: 'Raw OpenAPI component object to store under components.<kind>.<name>.',
	})
	@IsObject()
	readonly rawComponent!: OpenApiJsonObject;
}
