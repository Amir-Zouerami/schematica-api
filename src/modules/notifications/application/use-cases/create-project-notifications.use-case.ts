import { Inject, Injectable } from '@nestjs/common';

import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import type { ProjectNotifier } from '@/modules/notifications/application/types/project-notifier.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_MEMBERSHIP_REPOSITORY } from '@/modules/access-control/application/tokens/access-control.tokens';
import { ProjectNotification } from '@/modules/notifications/domain/project-notification.entity';
import { CLOCK } from '@/shared/application/tokens/clock.token';

import type { CreateProjectNotificationsCommand } from '../types/create-project-notification.command';
import type { ProjectNotificationRepository } from '../types/project-notification-repository.interface';

import { toNotificationActor } from '../support/notification-actor.mapper';
import { PROJECT_NOTIFICATION_REPOSITORY } from '../tokens/notifications.tokens';

/**
 * Emits one notification per project member except the actor that caused the event. This use-case is
 * intentionally internal-facing and does not authorize by itself; the caller already authorized the
 * business action that generated the notification.
 */
@Injectable()
export class CreateProjectNotificationsUseCase
	implements
		ProjectNotifier,
		UseCase<CreateProjectNotificationsCommand, readonly ProjectNotification[]>
{
	constructor(
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
		@Inject(PROJECT_NOTIFICATION_REPOSITORY)
		private readonly notifications: ProjectNotificationRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
	) {}

	async execute(
		command: CreateProjectNotificationsCommand,
	): Promise<readonly ProjectNotification[]> {
		const recipients = await this.memberships.listByProjectId(command.projectId);
		const actor = toNotificationActor(command.actor);
		const now = this.clock.now();
		const recipientUserIds = Array.from(
			new Set(
				recipients
					.map((membership) => membership.userId)
					.filter((userId) => userId !== command.actor.userId),
			),
		);
		const notifications = recipientUserIds.map((recipientUserId) =>
			ProjectNotification.create({
				projectId: command.projectId,
				recipientUserId,
				kind: command.kind,
				actor,
				subject: command.subject,
				title: command.title,
				body: command.body,
				now,
			}),
		);

		await this.notifications.saveMany(notifications);
		return notifications;
	}
}
