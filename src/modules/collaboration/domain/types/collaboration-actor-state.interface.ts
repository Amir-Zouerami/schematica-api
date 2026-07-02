import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Denormalized actor snapshot for live collaboration state. */
export interface CollaborationActorState {
	readonly userId: EntityId;
	readonly displayName: string;
	readonly email: string | null;
}
