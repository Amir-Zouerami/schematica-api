import type {
	ApiDocumentRevisionState,
	ApiDocumentRevisionSummaryState,
} from '@/modules/api-documents/domain/types/api-document-revision-state.interface';
import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Persistence port for active project API documents. Import use-cases write through this port and
 * viewer/editor use-cases read through it, so neither side depends on the future database adapter.
 */
export interface ApiDocumentRepository {
	saveCurrentDocument(document: CurrentApiDocumentState): Promise<void>;
	findCurrentByProjectId(projectId: EntityId): Promise<CurrentApiDocumentState | null>;
	listRevisionsByProjectId(
		projectId: EntityId,
	): Promise<readonly ApiDocumentRevisionSummaryState[]>;
	findRevisionByProjectId(
		projectId: EntityId,
		revision: number,
	): Promise<ApiDocumentRevisionState | null>;
}
