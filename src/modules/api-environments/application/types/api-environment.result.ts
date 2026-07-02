import type { ApiEnvironmentState } from '@/modules/api-environments/domain/types/api-environment-state.interface';

export interface ApiEnvironmentResult {
	readonly environment: ApiEnvironmentState;
}

export interface ApiEnvironmentListResult {
	readonly items: readonly ApiEnvironmentState[];
}

export interface DeleteApiEnvironmentResult {
	readonly deleted: boolean;
}
