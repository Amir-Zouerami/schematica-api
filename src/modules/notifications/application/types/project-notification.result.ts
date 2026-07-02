import type { PaginationMeta } from '@/shared/application/types/pagination.type';
import type { ProjectNotificationState } from '@/modules/notifications/domain/types/project-notification-state.interface';

export interface ProjectNotificationResult {
	readonly notification: ProjectNotificationState;
}

export interface ProjectNotificationListResult {
	readonly items: readonly ProjectNotificationState[];
	readonly meta: PaginationMeta;
	readonly unreadCount: number;
}

export interface MarkProjectNotificationsReadResult {
	readonly updatedCount: number;
}
