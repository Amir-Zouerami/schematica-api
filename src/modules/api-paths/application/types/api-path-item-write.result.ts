import type { ApiPathItemState } from '@/modules/api-paths/domain/types/api-path-item-state.interface';

export interface ApiPathItemWriteResult {
	readonly revision: number;
	readonly pathItem: ApiPathItemState;
}
