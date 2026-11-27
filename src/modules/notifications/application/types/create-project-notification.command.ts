import type { ProjectNotificationKind } from '@/modules/notifications/domain/types/notification-kind.type';
import type { NotificationSubjectState } from '@/modules/notifications/domain/types/notification-subject-state.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface CreateProjectNotificationsCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly kind: ProjectNotificationKind;
	readonly subject: NotificationSubjectState;
	readonly title: string;
	readonly body: string;
	/** Note text to look for `@name` in; people named there are told so instead. */
	readonly mentions?: { readonly text: string; readonly previousText?: string };
	/** Tell only the people newly mentioned, as when a note is edited. */
	readonly mentionsOnly?: boolean;
}
