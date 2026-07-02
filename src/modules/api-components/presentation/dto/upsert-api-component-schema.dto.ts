import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsObject, IsOptional, IsString } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Body DTO for creating or replacing a component schema. */
export class UpsertApiComponentSchemaDto {
	@ApiPropertyOptional({ example: 'object', nullable: true })
	@IsOptional()
	@IsString()
	readonly type?: string | null;

	@ApiPropertyOptional({ example: 'User', nullable: true })
	@IsOptional()
	@IsString()
	readonly title?: string | null;

	@ApiPropertyOptional({ example: 'User account payload.', nullable: true })
	@IsOptional()
	@IsString()
	readonly description?: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly properties?: OpenApiJsonObject;

	@ApiPropertyOptional({ type: [String], nullable: true, example: ['id', 'email'] })
	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	readonly requiredPropertyNames?: readonly string[] | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawSchema?: OpenApiJsonObject;
}
