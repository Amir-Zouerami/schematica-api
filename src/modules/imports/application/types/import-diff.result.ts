import type { OpenApiImportDiffState } from '@/modules/imports/domain/types/openapi-import-diff-state.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Diff result for one staged import compared with the active project API document. */
export interface ImportDiffResult {
	readonly projectId: EntityId;
	readonly importJobId: EntityId;
	readonly diff: OpenApiImportDiffState;
}
