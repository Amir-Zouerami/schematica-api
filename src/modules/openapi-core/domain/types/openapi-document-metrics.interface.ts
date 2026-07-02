import type { OpenApiJsonObject } from './openapi-json.type';

/** Reusable OpenAPI component sections that can appear under components. */
export type OpenApiComponentSectionName =
	| 'schemas'
	| 'responses'
	| 'parameters'
	| 'examples'
	| 'requestBodies'
	| 'headers'
	| 'securitySchemes'
	| 'links'
	| 'callbacks'
	| 'pathItems';

/** Count of one reusable component section. */
export interface OpenApiComponentSectionMetric {
	readonly kind: OpenApiComponentSectionName;
	readonly count: number;
}

/**
 * Compact document metrics used by shell/read-model endpoints. It intentionally reports counts only,
 * keeping expensive viewer-specific detail extraction inside the docs viewer.
 */
export interface OpenApiDocumentMetrics {
	readonly pathCount: number;
	readonly operationCount: number;
	readonly schemaCount: number;
	readonly componentCount: number;
	readonly componentGroups: readonly OpenApiComponentSectionMetric[];
	readonly webhookCount: number;
	readonly serverCount: number;
	readonly tagCount: number;
	readonly securitySchemeCount: number;
	readonly rawDocument: OpenApiJsonObject;
}
