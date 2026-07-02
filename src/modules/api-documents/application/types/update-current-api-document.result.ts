import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';

/** Result returned after replacing the active OpenAPI document through an editor save. */
export type UpdateCurrentApiDocumentResult = CurrentApiDocumentState;
