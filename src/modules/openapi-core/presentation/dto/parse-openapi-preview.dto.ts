import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';

import {
	openApiLintPolicies,
	openApiLintPolicyDescription,
	type OpenApiLintPolicy,
} from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';

const supportedOpenApiPreviewFormats = ['json', 'yaml'] as const;

/**
 * Request DTO for side-effect-free OpenAPI preview parsing. JSON and YAML are accepted here because
 * both are native OpenAPI syntaxes; non-OpenAPI source formats still belong in import plugins.
 */
export class ParseOpenApiPreviewDto {
	@ApiProperty({ enum: supportedOpenApiPreviewFormats, example: 'yaml' })
	@IsIn(supportedOpenApiPreviewFormats)
	readonly sourceFormat!: 'json' | 'yaml';

	@ApiProperty({ minLength: 2, description: 'Raw OpenAPI JSON or YAML document.' })
	@IsString()
	@MinLength(2)
	readonly content!: string;

	@ApiPropertyOptional({
		enum: openApiLintPolicies,
		example: 'warn',
		description: openApiLintPolicyDescription,
	})
	@IsOptional()
	@IsIn(openApiLintPolicies)
	readonly lintPolicy?: OpenApiLintPolicy;
}
