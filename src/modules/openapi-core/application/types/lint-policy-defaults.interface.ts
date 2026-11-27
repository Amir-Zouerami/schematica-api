import type { OpenApiLintPolicy } from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';

export interface LintPolicyDefaults {
	/** Used when a project does not set its own policy. */
	readonly validationPolicy: OpenApiLintPolicy;
}
