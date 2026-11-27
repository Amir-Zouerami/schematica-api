import type { CreateProjectNotificationsCommand } from '@/modules/notifications/application/types/create-project-notification.command';
import type { ProjectNotification } from '@/modules/notifications/domain/project-notification.entity';

/** Tells the members of a project that something happened. */
export interface ProjectNotifier {
	execute(command: CreateProjectNotificationsCommand): Promise<readonly ProjectNotification[]>;
}
