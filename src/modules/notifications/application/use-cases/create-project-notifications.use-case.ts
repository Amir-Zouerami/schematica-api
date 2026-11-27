import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAudience } from '@/modules/access-control/application/types/project-audience.interface';
import type { ProjectNotifier } from '@/modules/notifications/application/types/project-notifier.interface';
import type { AccountDirectory } from '@/shared/application/types/account-directory.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { PROJECT_AUDIENCE } from '@/modules/access-control/application/tokens/access-control.tokens';
import { mentionedHandles, mentionHandle } from '@/modules/notifications/domain/mentions';
import { ProjectNotification } from '@/modules/notifications/domain/project-notification.entity';
import { ACCOUNT_DIRECTORY } from '@/shared/application/tokens/account-directory.token';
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
		@Inject(PROJECT_AUDIENCE)
		private readonly audience: ProjectAudience,
		@Inject(ACCOUNT_DIRECTORY)
		private readonly accounts: AccountDirectory,
		@Inject(PROJECT_NOTIFICATION_REPOSITORY)
		private readonly notifications: ProjectNotificationRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
	) {}

	async execute(
		command: CreateProjectNotificationsCommand,
	): Promise<readonly ProjectNotification[]> {
		const everyone = await this.audience.listUserIds(command.projectId);
		const recipientUserIds = everyone.filter((userId) => userId !== command.actor.userId);
		const mentioned = await this.findMentioned(recipientUserIds, command);
		const actor = toNotificationActor(command.actor);
		const now = this.clock.now();

		const notifications = recipientUserIds
			.filter((userId) => command.mentionsOnly !== true || mentioned.has(userId))
			.map((recipientUserId) =>
				ProjectNotification.create({
					projectId: command.projectId,
					recipientUserId,
					kind: mentioned.has(recipientUserId) ? 'comment.mention' : command.kind,
					actor,
					subject: command.subject,
					title: mentioned.has(recipientUserId)
						? `${actor.displayName} mentioned you in a note`
						: command.title,
					body: command.body,
					now,
				}),
			);
		await this.notifications.saveMany(notifications);
		return notifications;
	}

	private async findMentioned(
		userIds: readonly EntityId[],
		{ mentions }: CreateProjectNotificationsCommand,
	): Promise<ReadonlySet<EntityId>> {
		if (mentions === undefined) return new Set();
		const before = mentionedHandles(mentions.previousText ?? '');
		const handles = new Set(
			[...mentionedHandles(mentions.text)].filter((handle) => !before.has(handle)),
		);
		if (handles.size === 0) return new Set();
		const accounts = await Promise.all(userIds.map((userId) => this.accounts.findUser(userId)));
		return new Set(
			userIds.filter((_, index) => {
				const account = accounts[index];
				return account != null && handles.has(mentionHandle(account.displayName));
			}),
		);
	}
}
