import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { CLOCK } from '@/shared/application/tokens/clock.token';

import type { MarkProjectNotificationsReadCommand } from '../types/mark-project-notifications-read.command';
import type { ProjectNotificationRepository } from '../types/project-notification-repository.interface';
import type { MarkProjectNotificationsReadResult } from '../types/project-notification.result';

import { PROJECT_NOTIFICATION_REPOSITORY } from '../tokens/notifications.tokens';

/** Bulk read operation for clearing a project's notification badge for the current member. */
@Injectable()
export class MarkProjectNotificationsReadUseCase implements UseCase<
	MarkProjectNotificationsReadCommand,
	MarkProjectNotificationsReadResult
> {
	constructor(
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorize: ProjectAuthorizer,
		@Inject(PROJECT_NOTIFICATION_REPOSITORY)
		private readonly notifications: ProjectNotificationRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
	) {}

	async execute(
		command: MarkProjectNotificationsReadCommand,
	): Promise<MarkProjectNotificationsReadResult> {
		await this.authorize.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'notification.read',
		});

		const updatedCount = await this.notifications.markAllRead(
			command.projectId,
			command.actor.userId,
			this.clock.now(),
		);
		return { updatedCount };
	}
}
