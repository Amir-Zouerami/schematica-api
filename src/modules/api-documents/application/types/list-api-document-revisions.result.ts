import type { ApiDocumentRevisionSummaryState } from '@/modules/api-documents/domain/types/api-document-revision-state.interface';

/** Revision timeline returned by the application layer. */
export interface ListApiDocumentRevisionsResult {
	readonly revisions: readonly ApiDocumentRevisionSummaryState[];
}
