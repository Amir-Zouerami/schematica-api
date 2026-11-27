import { Module } from '@nestjs/common';

import { PROJECT_NOTIFIER } from '@/modules/notifications/application/tokens/notifications.tokens';
import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { CreateProjectNotificationsUseCase } from './application/use-cases/create-project-notifications.use-case';
import { ListProjectNotificationsUseCase } from './application/use-cases/list-project-notifications.use-case';
import { MarkProjectNotificationReadUseCase } from './application/use-cases/mark-project-notification-read.use-case';
import { MarkProjectNotificationsReadUseCase } from './application/use-cases/mark-project-notifications-read.use-case';
import { NotificationsPersistenceModule } from './notifications-persistence.module';
import { ProjectNotificationsController } from './presentation/project-notifications.controller';

/** Project notification module for editor/review activity surfaced to each member. */
@Module({
	imports: [ClockModule, IdentityModule, AccessControlModule, NotificationsPersistenceModule],
	controllers: [ProjectNotificationsController],
	providers: [
		{ provide: PROJECT_NOTIFIER, useExisting: CreateProjectNotificationsUseCase },
		CreateProjectNotificationsUseCase,
		ListProjectNotificationsUseCase,
		MarkProjectNotificationReadUseCase,
		MarkProjectNotificationsReadUseCase,
	],
	exports: [PROJECT_NOTIFIER],
})
export class NotificationsModule {}
