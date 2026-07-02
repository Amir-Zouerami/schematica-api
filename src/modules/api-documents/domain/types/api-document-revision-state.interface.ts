import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { SupportedOpenApiVersion } from '@/modules/openapi-core/domain/types/openapi-version.type';

/**
 * Immutable snapshot of an active API document revision. Revisions are append-only editor history;
 * they let users inspect or restore prior OpenAPI states without changing the current-document port.
 */
export interface ApiDocumentRevisionState {
	readonly projectId: EntityId;
	readonly sourceImportJobId: EntityId;
	readonly revision: number;
	readonly document: OpenApiDocumentState;
	readonly createdAt: Date;
}

/**
 * Lightweight revision list item. It avoids returning the full OpenAPI JSON for timeline views while
 * still exposing enough metadata for users to choose a restore target confidently.
 */
export interface ApiDocumentRevisionSummaryState {
	readonly projectId: EntityId;
	readonly sourceImportJobId: EntityId;
	readonly revision: number;
	readonly title: string;
	readonly version: string;
	readonly openapiVersion: SupportedOpenApiVersion;
	readonly pathCount: number;
	readonly operationCount: number;
	readonly schemaCount: number;
	readonly createdAt: Date;
}
