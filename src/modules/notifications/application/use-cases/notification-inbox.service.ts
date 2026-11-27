import { Inject, Injectable } from '@nestjs/common';

import type { ProjectRoleResolver } from '@/modules/access-control/application/types/project-role-resolver.interface';
import type { ProjectNotificationState } from '@/modules/notifications/domain/types/project-notification-state.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { PROJECT_ROLE_RESOLVER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';

import type { ProjectNotificationRepository } from '../types/project-notification-repository.interface';
import type { ProjectNotificationListResult } from '../types/project-notification.result';

import { PROJECT_NOTIFICATION_REPOSITORY } from '../tokens/notifications.tokens';

/** One person's notifications from every project they can still open. */
@Injectable()
export class NotificationInboxService {
	constructor(
		@Inject(PROJECT_ROLE_RESOLVER)
		private readonly roles: ProjectRoleResolver,
		@Inject(PROJECT_NOTIFICATION_REPOSITORY)
		private readonly notifications: ProjectNotificationRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
	) {}

	async list(
		userId: EntityId,
		input: PaginationInput & { readonly unreadOnly: boolean },
	): Promise<ProjectNotificationListResult> {
		const projectIds = await this.roles.listProjectIds(userId);
		const [page, unreadCount] = await Promise.all([
			this.notifications.listInbox({ ...input, recipientUserId: userId, projectIds }),
			this.notifications.countUnreadInbox(userId, projectIds),
		]);
		return {
			items: page.items.map((notification) => notification.toState()),
			meta: page.meta,
			unreadCount,
		};
	}

	async setRead(
		userId: EntityId,
		notificationId: EntityId,
		read: boolean,
	): Promise<ProjectNotificationState> {
		const notification = await this.notifications.findById(notificationId);
		if (notification === null || notification.recipientUserId !== userId) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Notification was not found.');
		}
		const next = read
			? notification.markRead(this.clock.now())
			: notification.markUnread(this.clock.now());
		await this.notifications.save(next);
		return next.toState();
	}

	async markAllRead(userId: EntityId): Promise<number> {
		const projectIds = await this.roles.listProjectIds(userId);
		return this.notifications.markInboxRead(userId, projectIds, this.clock.now());
	}
}
