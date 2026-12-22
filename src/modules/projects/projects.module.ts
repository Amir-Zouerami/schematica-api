import { Module } from '@nestjs/common';

import { AdminAccessModule } from '@/modules/admin/admin-access.module';
import { AuditLogRecorderModule } from '@/modules/audit-log/audit-log-recorder.module';
import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiEnvironmentsPersistenceModule } from '../api-environments/api-environments-persistence.module';
import { CommentsPersistenceModule } from '../comments/comments-persistence.module';
import { ExportsPersistenceModule } from '../exports/exports-persistence.module';
import { NamespacesApplicationModule } from '../namespaces/namespaces-application.module';
import { NotificationsPersistenceModule } from '../notifications/notifications-persistence.module';
import { ProjectInvitationsPersistenceModule } from '../project-invitations/project-invitations-persistence.module';
import { DeleteProjectUseCase } from './application/use-cases/delete-project.use-case';
import { GetProjectUseCase } from './application/use-cases/get-project.use-case';
import { ListProjectsUseCase } from './application/use-cases/list-projects.use-case';
import { UpdateProjectUseCase } from './application/use-cases/update-project.use-case';
import { ProjectsController } from './presentation/projects.controller';
import { ProjectsApplicationModule } from './projects-application.module';
import { ProjectsPersistenceModule } from './projects-persistence.module';

/**
 * Project feature composition root. It imports persistence-only bindings for project-owned cleanup
 * targets so deleting a project does not force route modules into a circular dependency graph.
 */
@Module({
	imports: [
		AdminAccessModule,
		AuditLogRecorderModule,
		ClockModule,
		IdentityModule,
		AccessControlModule,
		NamespacesApplicationModule,
		ApiEnvironmentsPersistenceModule,
		ProjectsPersistenceModule,
		ProjectsApplicationModule,
		CommentsPersistenceModule,
		NotificationsPersistenceModule,
		ProjectInvitationsPersistenceModule,
		ExportsPersistenceModule,
	],
	controllers: [ProjectsController],
	providers: [ListProjectsUseCase, GetProjectUseCase, UpdateProjectUseCase, DeleteProjectUseCase],
	exports: [],
})
export class ProjectsModule {}
