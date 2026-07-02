import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ProjectNotificationKind } from '@/modules/notifications/domain/types/notification-kind.type';
import type { NotificationSubjectState } from '@/modules/notifications/domain/types/notification-subject-state.interface';

export interface CreateProjectNotificationsCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly kind: ProjectNotificationKind;
	readonly subject: NotificationSubjectState;
	readonly title: string;
	readonly body: string;
}
