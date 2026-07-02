import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Identity snapshot for the user whose action generated a notification. */
export interface NotificationActorState {
	readonly userId: EntityId;
	readonly displayName: string;
	readonly email: string | null;
}
