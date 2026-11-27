import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { NotificationsPersistenceModule } from '../notifications/notifications-persistence.module';
import { ProjectInvitationsPersistenceModule } from '../project-invitations/project-invitations-persistence.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { GetDashboardSummaryUseCase } from './application/use-cases/get-dashboard-summary.use-case';
import { DashboardController } from './presentation/dashboard.controller';

/** Authenticated dashboard composition root for frontend landing-page data. */
@Module({
	imports: [
		ClockModule,
		IdentityModule,
		AccessControlModule,
		ApiDocumentsPersistenceModule,
		ProjectsPersistenceModule,
		NotificationsPersistenceModule,
		ProjectInvitationsPersistenceModule,
	],
	controllers: [DashboardController],
	providers: [GetDashboardSummaryUseCase],
})
export class DashboardModule {}
