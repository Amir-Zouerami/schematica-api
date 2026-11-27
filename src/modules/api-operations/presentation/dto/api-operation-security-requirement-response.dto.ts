import { ApiProperty } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { apiOperationMethods } from '@/modules/api-operations/domain/types/api-operation-method.type';

/** Operation-level OpenAPI Security Requirement Object response. */
export class ApiOperationSecurityRequirementResponseDto {
	@ApiProperty({ example: '/users/{userId}' })
	readonly path!: string;

	@ApiProperty({ enum: apiOperationMethods, example: 'get' })
	readonly method!: string;

	@ApiProperty({ example: 0 })
	readonly index!: number;

	@ApiProperty({ type: [String], example: ['oauth2'] })
	readonly schemeNames!: readonly string[];

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawRequirement!: OpenApiJsonObject;
}
