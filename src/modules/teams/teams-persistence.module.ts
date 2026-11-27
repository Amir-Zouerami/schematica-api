import { Module } from '@nestjs/common';

import { TEAM_REPOSITORY } from './application/tokens/teams.tokens';
import { SqlTeamRepository } from './infrastructure/repositories/sql-team.repository';

@Module({
	providers: [{ provide: TEAM_REPOSITORY, useClass: SqlTeamRepository }],
	exports: [TEAM_REPOSITORY],
})
export class TeamsPersistenceModule {}
