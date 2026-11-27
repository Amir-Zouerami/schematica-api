import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';

import type { ListProjectNotificationsQuery } from '../types/list-project-notifications.query';
import type { ProjectNotificationRepository } from '../types/project-notification-repository.interface';
import type { ProjectNotificationListResult } from '../types/project-notification.result';

import { PROJECT_NOTIFICATION_REPOSITORY } from '../tokens/notifications.tokens';

/** Lists the current member's project notifications without exposing other recipients' read state. */
@Injectable()
export class ListProjectNotificationsUseCase implements UseCase<
	ListProjectNotificationsQuery,
	ProjectNotificationListResult
> {
	constructor(
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorize: ProjectAuthorizer,
		@Inject(PROJECT_NOTIFICATION_REPOSITORY)
		private readonly notifications: ProjectNotificationRepository,
	) {}

	async execute(query: ListProjectNotificationsQuery): Promise<ProjectNotificationListResult> {
		await this.authorize.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'notification.read',
		});

		const page = await this.notifications.listForRecipient({
			projectId: query.projectId,
			recipientUserId: query.actor.userId,
			unreadOnly: query.unreadOnly,
			page: query.page,
			pageSize: query.pageSize,
		});
		const unreadCount = await this.notifications.countUnreadByProject(
			query.projectId,
			query.actor.userId,
		);

		return {
			items: page.items.map((notification) => notification.toState()),
			meta: page.meta,
			unreadCount,
		};
	}
}
