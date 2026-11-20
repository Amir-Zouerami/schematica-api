import { Module } from '@nestjs/common';

import { PROJECT_NOTIFICATION_REPOSITORY } from './application/tokens/notifications.tokens';
import { SqlProjectNotificationRepository } from './infrastructure/repositories/sql-project-notification.repository';

/** Notification repository binding shared by inbox routes and project cleanup. */
@Module({
	providers: [
		{
			provide: PROJECT_NOTIFICATION_REPOSITORY,
			useClass: SqlProjectNotificationRepository,
		},
	],
	exports: [PROJECT_NOTIFICATION_REPOSITORY],
})
export class NotificationsPersistenceModule {}
