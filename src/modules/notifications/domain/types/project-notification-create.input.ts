import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { NotificationActorState } from './notification-actor-state.interface';
import type { ProjectNotificationKind } from './notification-kind.type';
import type { NotificationSubjectState } from './notification-subject-state.interface';

export interface ProjectNotificationCreateInput {
	readonly projectId: EntityId;
	readonly recipientUserId: EntityId;
	readonly kind: ProjectNotificationKind;
	readonly actor: NotificationActorState;
	readonly subject: NotificationSubjectState;
	readonly title: string;
	readonly body: string;
	readonly now: Date;
}
