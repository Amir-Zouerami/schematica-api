import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Update-response DTO. Undefined keeps fields unchanged; null/empty descriptions normalize safely. */
export class UpdateApiResponseDto {
	@ApiPropertyOptional({ example: 'User was not found.', nullable: true })
	@IsOptional()
	@IsString()
	readonly description?: string | null;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	@IsOptional()
	@IsObject()
	readonly rawResponse?: OpenApiJsonObject;
}
