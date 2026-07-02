import type { OpenApiLintPolicy } from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';

/** Input passed to import plugins after project policy has been resolved by the orchestration layer. */
export interface ImporterPreviewInput {
	readonly content: string;
	readonly lintPolicy?: OpenApiLintPolicy;
}
