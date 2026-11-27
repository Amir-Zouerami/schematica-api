import type { ProjectNotification } from '@/modules/notifications/domain/project-notification.entity';
import type { PaginatedResult, PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface ListProjectNotificationsInput extends PaginationInput {
	readonly projectId: EntityId;
	readonly recipientUserId: EntityId;
	readonly unreadOnly: boolean;
}

/** Repository port for recipient-specific project notifications. */
export interface InboxInput extends PaginationInput {
	readonly recipientUserId: EntityId;
	readonly projectIds: readonly EntityId[];
	readonly unreadOnly: boolean;
}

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
	/** One person's notifications across the given projects. */
	listInbox(input: InboxInput): Promise<PaginatedResult<ProjectNotification>>;
	countUnreadInbox(recipientUserId: EntityId, projectIds: readonly EntityId[]): Promise<number>;
	markInboxRead(
		recipientUserId: EntityId,
		projectIds: readonly EntityId[],
		readAt: Date,
	): Promise<number>;
}
