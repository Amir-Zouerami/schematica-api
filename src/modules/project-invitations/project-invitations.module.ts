import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { DatabaseModule } from '@/platform/database/database.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { AcceptProjectInvitationUseCase } from './application/use-cases/accept-project-invitation.use-case';
import { CreateProjectInvitationUseCase } from './application/use-cases/create-project-invitation.use-case';
import { ListMyProjectInvitationsUseCase } from './application/use-cases/list-my-project-invitations.use-case';
import { ListProjectInvitationsUseCase } from './application/use-cases/list-project-invitations.use-case';
import { RevokeProjectInvitationUseCase } from './application/use-cases/revoke-project-invitation.use-case';
import { ProjectInvitationsController } from './presentation/project-invitations.controller';
import { ProjectInvitationsPersistenceModule } from './project-invitations-persistence.module';

/** Project invitations module for email-bound membership onboarding. */
@Module({
	imports: [
		ClockModule,
		IdentityModule,
		DatabaseModule,
		AccessControlModule,
		AuditLogModule,
		ProjectInvitationsPersistenceModule,
		ProjectsPersistenceModule,
	],
	controllers: [ProjectInvitationsController],
	providers: [
		ListProjectInvitationsUseCase,
		ListMyProjectInvitationsUseCase,
		CreateProjectInvitationUseCase,
		AcceptProjectInvitationUseCase,
		RevokeProjectInvitationUseCase,
	],
})
export class ProjectInvitationsModule {}
