import { Module } from '@nestjs/common';

import { AdminAccessModule } from '@/modules/admin/admin-access.module';
import { AuditLogModule } from '@/modules/audit-log/audit-log.module';
import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { DeleteTeamUseCase } from './application/use-cases/delete-team.use-case';
import { ListTeamsUseCase } from './application/use-cases/list-teams.use-case';
import { SaveTeamUseCase } from './application/use-cases/save-team.use-case';
import { TeamsController } from './presentation/teams.controller';
import { TeamsPersistenceModule } from './teams-persistence.module';

/** Teams of people, administered by instance administrators. */
@Module({
	imports: [
		AdminAccessModule,
		AuditLogModule,
		ClockModule,
		IdentityModule,
		TeamsPersistenceModule,
	],
	controllers: [TeamsController],
	providers: [ListTeamsUseCase, SaveTeamUseCase, DeleteTeamUseCase],
})
export class TeamsModule {}
