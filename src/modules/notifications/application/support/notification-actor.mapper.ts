import type { NotificationActorState } from '@/modules/notifications/domain/types/notification-actor-state.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';

export function toNotificationActor(actor: AuthenticatedActor): NotificationActorState {
	return {
		userId: actor.userId,
		displayName: actor.displayName,
		email: actor.email,
	};
}
