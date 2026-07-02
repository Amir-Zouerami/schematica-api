import type { ApiPathItemState } from '@/modules/api-paths/domain/types/api-path-item-state.interface';

export interface ApiPathItemDetailResult {
	readonly revision: number;
	readonly pathItem: ApiPathItemState;
}
