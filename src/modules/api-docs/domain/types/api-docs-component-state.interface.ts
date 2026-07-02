import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Reusable OpenAPI component sections surfaced by the read-only docs viewer. */
export type ApiDocsComponentKind =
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

/** Summary of a reusable OpenAPI component object in the docs viewer. */
export interface ApiDocsComponentSummaryState {
	readonly kind: ApiDocsComponentKind;
	readonly name: string;
	readonly title: string | null;
	readonly description: string | null;
	readonly type: string | null;
	readonly referencedByOperationCount: number;
}

/** Group of reusable components of the same OpenAPI component kind. */
export interface ApiDocsComponentGroupState {
	readonly kind: ApiDocsComponentKind;
	readonly count: number;
	readonly items: readonly ApiDocsComponentSummaryState[];
}

/** Full reusable OpenAPI component detail returned by the docs viewer. */
export interface ApiDocsComponentDetailState extends ApiDocsComponentSummaryState {
	readonly referencedByOperations: readonly string[];
	readonly rawComponent: OpenApiJsonObject;
}

/** Component index returned by docs viewer component routes. */
export interface ApiDocsComponentIndexState {
	readonly groups: readonly ApiDocsComponentGroupState[];
	readonly totalCount: number;
}
