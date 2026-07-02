import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString } from 'class-validator';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Upsert DTO for one reusable component example. */
export class UpsertApiComponentExampleDto {
	@ApiPropertyOptional({ example: 'Created user example', nullable: true })
	@IsOptional()
	@IsString()
	readonly summary?: string | null;

	@ApiPropertyOptional({ example: 'A reusable example payload.', nullable: true })
	@IsOptional()
	@IsString()
	readonly description?: string | null;

	@ApiPropertyOptional({ description: 'JSON example value.' })
	@IsOptional()
	readonly value?: OpenApiJsonValue;

	@ApiPropertyOptional({ example: 'https://example.com/user-created.json', nullable: true })
	@IsOptional()
	@IsString()
	readonly externalValue?: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawExample?: OpenApiJsonObject;
}
