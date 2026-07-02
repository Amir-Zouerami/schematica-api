import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ExportedArtifactState } from '@/modules/exports/domain/types/exported-artifact-state.interface';

/**
 * Export result returned to HTTP clients. The generated content stays inline for immediate download,
 * while job metadata lets the frontend link the same response to persistent export history.
 */
export interface ExportProjectApiDocumentResult extends ExportedArtifactState {
	readonly exportJobId: EntityId;
	readonly createdAt: string;
}
