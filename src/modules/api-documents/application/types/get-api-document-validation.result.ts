import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ValidateOpenApiDocumentResult } from '@/modules/openapi-core/application/types/validate-openapi-document.result';

/**
 * Project validation read model. Revision metadata lets the frontend pair validation results with the
 * exact document copy currently loaded in the editor.
 */
export interface GetApiDocumentValidationResult {
	readonly projectId: EntityId;
	readonly revision: number;
	readonly title: string;
	readonly validatedAt: string;
	readonly report: ValidateOpenApiDocumentResult;
}
