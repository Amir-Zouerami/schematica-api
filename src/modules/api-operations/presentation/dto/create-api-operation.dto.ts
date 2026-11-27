import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsIn, IsObject, IsOptional, IsString, Matches } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { apiOperationMethods } from '@/modules/api-operations/domain/types/api-operation-method.type';

/**
 * Create-operation DTO. Simple fields are enough for common editor forms; rawOperation allows an
 * advanced editor to preserve vendor extensions and fields not yet modeled by Schematica UI controls.
 */
export class CreateApiOperationDto {
	@ApiProperty({ example: '/users/{userId}' })
	@IsString()
	@Matches(/^\//, { message: 'path must start with /' })
	path!: string;

	@ApiProperty({ enum: apiOperationMethods, example: 'get' })
	@IsString()
	@IsIn([...apiOperationMethods])
	method!: string;

	@ApiPropertyOptional({ example: 'getUser' })
	@IsOptional()
	@IsString()
	operationId?: string;

	@ApiPropertyOptional({ example: 'Get a user' })
	@IsOptional()
	@IsString()
	summary?: string;

	@ApiPropertyOptional({ example: 'Returns a user by id.' })
	@IsOptional()
	@IsString()
	description?: string;

	@ApiPropertyOptional({ type: [String], example: ['Users'] })
	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	tags?: string[];

	@ApiPropertyOptional({ example: true })
	@IsOptional()
	@IsBoolean()
	deprecated?: boolean;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
	@IsOptional()
	@IsObject()
	externalDocs?: OpenApiJsonObject | null;

	@ApiPropertyOptional({
		type: 'array',
		items: { type: 'object', additionalProperties: true },
		nullable: true,
	})
	@IsOptional()
	@IsArray()
	@IsObject({ each: true })
	security?: OpenApiJsonObject[] | null;

	@ApiPropertyOptional({
		type: 'array',
		items: { type: 'object', additionalProperties: true },
		nullable: true,
	})
	@IsOptional()
	@IsArray()
	@IsObject({ each: true })
	servers?: OpenApiJsonObject[] | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	rawOperation?: OpenApiJsonObject;
}
