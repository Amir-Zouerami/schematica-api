import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString, Matches } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Create-response DTO. rawResponse supports advanced OpenAPI response fields and extensions. */
export class CreateApiResponseDto {
	@ApiProperty({ example: '404' })
	@IsString()
	@Matches(/^([1-5][0-9][0-9]|default)$/u, {
		message: 'statusCode must be an HTTP status code or default',
	})
	readonly statusCode!: string;

	@ApiPropertyOptional({ example: 'User was not found.' })
	@IsOptional()
	@IsString()
	readonly description?: string;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawResponse?: OpenApiJsonObject;
}
