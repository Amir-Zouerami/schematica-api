import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { CreateProjectUseCase } from './application/use-cases/create-project.use-case';
import { ProjectsPersistenceModule } from './projects-persistence.module';

/** Project use cases that other features run as well, without pulling in the project routes. */
@Module({
	imports: [ClockModule, AccessControlModule, ProjectsPersistenceModule],
	providers: [CreateProjectUseCase],
	exports: [CreateProjectUseCase],
})
export class ProjectsApplicationModule {}
