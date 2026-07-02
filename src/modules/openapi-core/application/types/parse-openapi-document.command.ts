import type { OpenApiLintPolicy } from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';

/**
 * Command used by import and preview flows. Source format remains explicit so cURL, Postman,
 * Insomnia, HAR, JSON, and YAML can become independent plugins instead of branching inside one blob.
 */
export interface ParseOpenApiDocumentCommand {
	readonly content: string;
	readonly sourceFormat: 'json' | 'yaml';
	readonly lintPolicy?: OpenApiLintPolicy;
}
