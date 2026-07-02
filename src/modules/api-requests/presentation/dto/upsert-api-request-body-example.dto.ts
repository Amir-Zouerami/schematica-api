import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString } from 'class-validator';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Upsert DTO for one named requestBody example. */
export class UpsertApiRequestBodyExampleDto {
	@ApiProperty({ example: 'application/json' })
	@IsString()
	readonly mediaType!: string;

	@ApiProperty({ example: 'create-user' })
	@IsString()
	readonly name!: string;

	@ApiPropertyOptional({ example: 'Create user request', nullable: true })
	@IsOptional()
	@IsString()
	readonly summary?: string | null;

	@ApiPropertyOptional({ example: 'A realistic request payload.', nullable: true })
	@IsOptional()
	@IsString()
	readonly description?: string | null;

	@ApiPropertyOptional({ description: 'JSON example value.' })
	@IsOptional()
	readonly value?: OpenApiJsonValue;

	@ApiPropertyOptional({ example: 'https://example.com/create-user.json', nullable: true })
	@IsOptional()
	@IsString()
	readonly externalValue?: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawExample?: OpenApiJsonObject;
}
