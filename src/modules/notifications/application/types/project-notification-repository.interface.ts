import type { PaginatedResult, PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ProjectNotification } from '@/modules/notifications/domain/project-notification.entity';

export interface ListProjectNotificationsInput extends PaginationInput {
	readonly projectId: EntityId;
	readonly recipientUserId: EntityId;
	readonly unreadOnly: boolean;
}

/** Repository port for recipient-specific project notifications. */
export interface ProjectNotificationRepository {
	save(notification: ProjectNotification): Promise<void>;
	saveMany(notifications: readonly ProjectNotification[]): Promise<void>;
	findById(notificationId: EntityId): Promise<ProjectNotification | null>;
	listForRecipient(
		input: ListProjectNotificationsInput,
	): Promise<PaginatedResult<ProjectNotification>>;
	countUnreadByProject(projectId: EntityId, recipientUserId: EntityId): Promise<number>;
	markAllRead(projectId: EntityId, recipientUserId: EntityId, readAt: Date): Promise<number>;
	deleteByProject(projectId: EntityId): Promise<void>;
}
