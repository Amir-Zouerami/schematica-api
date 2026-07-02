import type { ApiMetadataState } from '@/modules/api-metadata/domain/types/api-metadata-state.interface';

/** Metadata mutation result with the new active document revision. */
export interface UpdateApiMetadataResult {
	readonly revision: number;
	readonly metadata: ApiMetadataState;
}
