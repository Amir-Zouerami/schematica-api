import { Module } from '@nestjs/common';

import { PROJECT_REPOSITORY } from './application/types/project-repository.token';
import { SqlProjectRepository } from './infrastructure/repositories/sql-project.repository';

/** Durable project repository binding shared by project-adjacent modules without importing project routes. */
@Module({
	providers: [
		{
			provide: PROJECT_REPOSITORY,
			useClass: SqlProjectRepository,
		},
	],
	exports: [PROJECT_REPOSITORY],
})
export class ProjectsPersistenceModule {}
