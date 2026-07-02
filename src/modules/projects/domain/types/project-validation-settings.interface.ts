import type { OpenApiLintPolicy } from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';

export interface ProjectValidationSettings {
	readonly lintPolicy: OpenApiLintPolicy;
}
