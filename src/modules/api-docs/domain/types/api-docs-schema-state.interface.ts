import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Compact reusable schema item shown in schema navigation. */
export interface ApiDocsSchemaSummaryState {
	readonly name: string;
	readonly type: string | null;
	readonly title: string | null;
	readonly description: string | null;
	readonly propertyCount: number;
	readonly requiredCount: number;
	readonly referencedByOperationCount: number;
}

/** Full schema detail read model including operation reference backlinks. */
export interface ApiDocsSchemaDetailState extends ApiDocsSchemaSummaryState {
	readonly referencedByOperations: readonly string[];
	readonly rawSchema: OpenApiJsonObject;
}
