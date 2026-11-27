import { Module } from '@nestjs/common';

import { PROJECT_CREATOR } from '@/modules/projects/application/tokens/projects.tokens';
import { ClockModule } from '@/platform/clock/clock.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { CreateProjectUseCase } from './application/use-cases/create-project.use-case';
import { ProjectsPersistenceModule } from './projects-persistence.module';

/** Project use cases that other features run as well, without pulling in the project routes. */
@Module({
	imports: [ClockModule, AccessControlModule, ProjectsPersistenceModule],
	providers: [
		{ provide: PROJECT_CREATOR, useExisting: CreateProjectUseCase },
		CreateProjectUseCase,
	],
	exports: [PROJECT_CREATOR, CreateProjectUseCase],
})
export class ProjectsApplicationModule {}
