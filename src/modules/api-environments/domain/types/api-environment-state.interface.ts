import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ApiEnvironmentVariableState } from './api-environment-variable-state.interface';

/** Project-scoped runtime/export environment. */
export interface ApiEnvironmentState {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly name: string;
	readonly description: string | null;
	readonly variables: readonly ApiEnvironmentVariableState[];
	readonly createdAt: Date;
	readonly updatedAt: Date;
}
