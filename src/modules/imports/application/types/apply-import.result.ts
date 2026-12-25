import type { ImportApplyMode } from '@/modules/imports/domain/types/import-apply-mode.type';
import type { OpenApiImportDiffState } from '@/modules/imports/domain/types/openapi-import-diff-state.interface';
import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ImportApplySelectionSummary } from './import-apply-selection-summary.interface';

/** Apply result for the imported document now considered active for a project. */
export interface ApplyImportResult {
	readonly projectId: EntityId;
	readonly importJobId: EntityId;
	readonly importedAt: string;
	readonly mode: ImportApplyMode;
	readonly deleteMissing: boolean;
	readonly selection: ImportApplySelectionSummary;
	readonly revision: number;
	readonly document: OpenApiDocumentState;
	readonly diff: OpenApiImportDiffState;
	readonly environments: ImportedEnvironmentOutcome;
}

/** What became of the environments an import carried: made, or left out and why. */
export interface ImportedEnvironmentOutcome {
	readonly created: readonly string[];
	readonly skipped: readonly { readonly name: string; readonly reason: string }[];
}
