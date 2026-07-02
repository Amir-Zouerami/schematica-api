import type { ApiMetadataState } from '@/modules/api-metadata/domain/types/api-metadata-state.interface';

/** Document metadata read result with active document revision for ETag continuation. */
export interface ReadApiMetadataResult {
	readonly revision: number;
	readonly metadata: ApiMetadataState;
}
