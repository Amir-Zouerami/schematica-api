import type { ApiPathItemState } from '@/modules/api-paths/domain/types/api-path-item-state.interface';

export interface ApiPathItemListResult {
	readonly revision: number;
	readonly paths: readonly ApiPathItemState[];
}
