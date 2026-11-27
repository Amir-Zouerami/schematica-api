import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface TeamState {
	readonly id: EntityId;
	readonly name: string;
	readonly memberIds: readonly EntityId[];
	readonly createdAt: Date;
	readonly updatedAt: Date;
}
