import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';
import type { ImportWarning } from '@/modules/imports/domain/types/import-warning.interface';
import type { ImportedEnvironmentSummary } from '@/modules/imports/domain/types/imported-environment-summary.interface';
import type { OpenApiImportDiffState } from '@/modules/imports/domain/types/openapi-import-diff-state.interface';
import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Preview result returned to the UI before the user applies the import. The document is normalized,
 * project state remains unchanged, and the diff is computed against the current active document.
 */
export interface ImportPreviewResult {
	readonly importJobId: EntityId;
	readonly projectId: EntityId;
	readonly sourceFormat: ImportSourceFormat;
	readonly document: OpenApiDocumentState;
	readonly warnings: readonly ImportWarning[];
	readonly diff: OpenApiImportDiffState;
	/** Created when the import is applied, if the person applying may manage environments. */
	readonly environments: readonly ImportedEnvironmentSummary[];
}
