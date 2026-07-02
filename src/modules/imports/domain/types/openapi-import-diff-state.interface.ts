import type { OpenApiImportChangeType } from './openapi-import-change-type.type';

export interface OpenApiImportChangedPathState {
	readonly path: string;
	readonly changeType: OpenApiImportChangeType;
}

export interface OpenApiImportChangedOperationState {
	readonly path: string;
	readonly method: string;
	readonly changeType: OpenApiImportChangeType;
}

export interface OpenApiImportChangedSchemaState {
	readonly name: string;
	readonly changeType: OpenApiImportChangeType;
}

export interface OpenApiImportChangedComponentState {
	readonly kind: string;
	readonly name: string;
	readonly changeType: OpenApiImportChangeType;
}

export interface OpenApiImportChangedWebhookState {
	readonly name: string;
	readonly changeType: OpenApiImportChangeType;
}

export interface OpenApiImportDiffSummaryState {
	readonly hasCurrentDocument: boolean;
	readonly currentRevision: number | null;
	readonly metadataChanged: boolean;
	readonly pathChanges: Readonly<Record<OpenApiImportChangeType, number>>;
	readonly operationChanges: Readonly<Record<OpenApiImportChangeType, number>>;
	readonly schemaChanges: Readonly<Record<OpenApiImportChangeType, number>>;
	readonly componentChanges: Readonly<Record<OpenApiImportChangeType, number>>;
	readonly webhookChanges: Readonly<Record<OpenApiImportChangeType, number>>;
}

/**
 * Side-effect-free import diff. It is intentionally OpenAPI-aware at path/operation/component level
 * so the frontend can render a useful preview without treating the whole document as one text blob.
 */
export interface OpenApiImportDiffState {
	readonly summary: OpenApiImportDiffSummaryState;
	readonly paths: readonly OpenApiImportChangedPathState[];
	readonly operations: readonly OpenApiImportChangedOperationState[];
	readonly schemas: readonly OpenApiImportChangedSchemaState[];
	readonly components: readonly OpenApiImportChangedComponentState[];
	readonly webhooks: readonly OpenApiImportChangedWebhookState[];
}
