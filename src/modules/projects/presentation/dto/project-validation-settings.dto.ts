import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

import {
	openApiLintPolicies,
	openApiLintPolicyDescription,
	type OpenApiLintPolicy,
} from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';

export class ProjectValidationSettingsDto {
	@ApiProperty({
		enum: openApiLintPolicies,
		example: 'warn',
		description: openApiLintPolicyDescription,
	})
	@IsIn(openApiLintPolicies)
	readonly lintPolicy!: OpenApiLintPolicy;
}
