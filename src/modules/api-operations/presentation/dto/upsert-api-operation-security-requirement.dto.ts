import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, Matches } from 'class-validator';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Body for appending or replacing one operation-level Security Requirement Object. */
export class UpsertApiOperationSecurityRequirementDto {
	@ApiPropertyOptional({
		example: '0',
		description: 'Existing index to replace. Omit to append.',
	})
	@IsOptional()
	@Matches(/^\d+$/u)
	readonly index?: string;

	@ApiProperty({ type: 'object', additionalProperties: true, example: { oauth2: ['read'] } })
	@IsObject()
	readonly rawRequirement!: OpenApiJsonObject;
}
