import { Module } from '@nestjs/common';

import { PROJECT_INVITATION_REPOSITORY } from './application/tokens/project-invitations.tokens';
import { SqlProjectInvitationRepository } from './infrastructure/repositories/sql-project-invitation.repository';

/** Durable project invitation repository binding shared without importing invitation routes. */
@Module({
	providers: [
		{
			provide: PROJECT_INVITATION_REPOSITORY,
			useClass: SqlProjectInvitationRepository,
		},
	],
	exports: [PROJECT_INVITATION_REPOSITORY],
})
export class ProjectInvitationsPersistenceModule {}
