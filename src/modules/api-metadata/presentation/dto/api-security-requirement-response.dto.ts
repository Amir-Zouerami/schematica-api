import { ApiProperty } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Root-level OpenAPI Security Requirement Object response. */
export class ApiSecurityRequirementResponseDto {
	@ApiProperty({ example: 0 })
	readonly index!: number;

	@ApiProperty({ type: [String], example: ['oauth2'] })
	readonly schemeNames!: readonly string[];

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawRequirement!: OpenApiJsonObject;
}
