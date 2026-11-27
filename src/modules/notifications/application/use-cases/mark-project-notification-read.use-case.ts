import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';

import type { MarkProjectNotificationReadCommand } from '../types/mark-project-notification-read.command';
import type { ProjectNotificationRepository } from '../types/project-notification-repository.interface';
import type { ProjectNotificationResult } from '../types/project-notification.result';

import { PROJECT_NOTIFICATION_REPOSITORY } from '../tokens/notifications.tokens';

/** Updates only the caller's notification read state, preserving notification ownership isolation. */
@Injectable()
export class MarkProjectNotificationReadUseCase implements UseCase<
	MarkProjectNotificationReadCommand,
	ProjectNotificationResult
> {
	constructor(
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorize: ProjectAuthorizer,
		@Inject(PROJECT_NOTIFICATION_REPOSITORY)
		private readonly notifications: ProjectNotificationRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
	) {}

	async execute(command: MarkProjectNotificationReadCommand): Promise<ProjectNotificationResult> {
		await this.authorize.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'notification.read',
		});

		const notification = await this.notifications.findById(command.notificationId);
		if (
			notification === null ||
			notification.projectId !== command.projectId ||
			notification.recipientUserId !== command.actor.userId
		) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project notification was not found.');
		}

		const nextNotification = command.read
			? notification.markRead(this.clock.now())
			: notification.markUnread(this.clock.now());
		await this.notifications.save(nextNotification);

		return { notification: nextNotification.toState() };
	}
}
