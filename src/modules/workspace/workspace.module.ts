import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { ApiEnvironmentsPersistenceModule } from '../api-environments/api-environments-persistence.module';
import { CommentsPersistenceModule } from '../comments/comments-persistence.module';
import { ExportsPersistenceModule } from '../exports/exports-persistence.module';
import { ImportsPersistenceModule } from '../imports/imports-persistence.module';
import { NotificationsPersistenceModule } from '../notifications/notifications-persistence.module';
import { ProjectInvitationsPersistenceModule } from '../project-invitations/project-invitations-persistence.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { GetProjectWorkspaceSummaryUseCase } from './application/use-cases/get-project-workspace-summary.use-case';
import { ProjectWorkspaceController } from './presentation/project-workspace.controller';

/**
 * Workspace module provides aggregate read models for frontend route entry. It intentionally imports
 * persistence-only modules so it cannot create feature-route cycles while composing project state.
 */
@Module({
	imports: [
		AccessControlModule,
		ApiDocumentsPersistenceModule,
		ApiEnvironmentsPersistenceModule,
		ClockModule,
		CommentsPersistenceModule,
		IdentityModule,
		ExportsPersistenceModule,
		ImportsPersistenceModule,
		NotificationsPersistenceModule,
		ProjectInvitationsPersistenceModule,
		ProjectsPersistenceModule,
	],
	controllers: [ProjectWorkspaceController],
	providers: [GetProjectWorkspaceSummaryUseCase],
})
export class WorkspaceModule {}
