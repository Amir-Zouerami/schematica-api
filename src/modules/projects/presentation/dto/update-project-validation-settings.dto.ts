import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

import {
	openApiLintPolicies,
	type OpenApiLintPolicy,
	openApiLintPolicyDescription,
} from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';

export class UpdateProjectValidationSettingsDto {
	@ApiPropertyOptional({
		enum: openApiLintPolicies,
		example: 'warn',
		description: openApiLintPolicyDescription,
	})
	@IsOptional()
	@IsIn(openApiLintPolicies)
	readonly lintPolicy?: OpenApiLintPolicy;
}
