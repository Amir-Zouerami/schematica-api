import type { ProjectNotificationListResult } from '@/modules/notifications/application/types/project-notification.result';
import type { NotificationActorState } from '@/modules/notifications/domain/types/notification-actor-state.interface';
import type { NotificationSubjectState } from '@/modules/notifications/domain/types/notification-subject-state.interface';
import type { ProjectNotificationState } from '@/modules/notifications/domain/types/project-notification-state.interface';

import type { MarkProjectNotificationsReadResponseDto } from '../dto/mark-project-notifications-read-response.dto';
import type { NotificationActorResponseDto } from '../dto/notification-actor-response.dto';
import type { NotificationSubjectResponseDto } from '../dto/notification-subject-response.dto';
import type { ProjectNotificationListResponseDto } from '../dto/project-notification-list-response.dto';
import type { ProjectNotificationResponseDto } from '../dto/project-notification-response.dto';

export function toProjectNotificationResponseDto(
	state: ProjectNotificationState,
): ProjectNotificationResponseDto {
	return {
		id: state.id,
		projectId: state.projectId,
		recipientUserId: state.recipientUserId,
		kind: state.kind,
		actor: toNotificationActorResponseDto(state.actor),
		subject: toNotificationSubjectResponseDto(state.subject),
		title: state.title,
		body: state.body,
		readAt: state.readAt === null ? null : state.readAt.toISOString(),
		createdAt: state.createdAt.toISOString(),
		updatedAt: state.updatedAt.toISOString(),
	};
}

export function toProjectNotificationListResponseDto(
	result: ProjectNotificationListResult,
): ProjectNotificationListResponseDto {
	return {
		items: result.items.map(toProjectNotificationResponseDto),
		meta: result.meta,
		unreadCount: result.unreadCount,
	};
}

export function toMarkProjectNotificationsReadResponseDto(
	updatedCount: number,
): MarkProjectNotificationsReadResponseDto {
	return { updatedCount };
}

function toNotificationActorResponseDto(
	state: NotificationActorState,
): NotificationActorResponseDto {
	return {
		userId: state.userId,
		displayName: state.displayName,
		email: state.email,
	};
}

function toNotificationSubjectResponseDto(
	state: NotificationSubjectState,
): NotificationSubjectResponseDto {
	return {
		type: state.type,
		id: state.id,
		resource: { ...state.resource },
	};
}
