import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';

/**
 * Active OpenAPI document attached to a project. Revision is the optimistic-concurrency token used
 * by HTTP If-Match and later durable database writes, so stale editor saves cannot overwrite newer
 * imports or manual edits.
 */
export interface CurrentApiDocumentState {
	readonly projectId: EntityId;
	readonly sourceImportJobId: EntityId;
	readonly document: OpenApiDocumentState;
	readonly revision: number;
	readonly importedAt: Date;
	readonly updatedAt: Date;
}
