import { Module } from '@nestjs/common';

import { AuditLogRecorderModule } from '@/modules/audit-log/audit-log-recorder.module';
import { PROJECT_CREATOR } from '@/modules/projects/application/tokens/projects.tokens';
import { ClockModule } from '@/platform/clock/clock.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { NamespacesApplicationModule } from '../namespaces/namespaces-application.module';
import { CreateProjectUseCase } from './application/use-cases/create-project.use-case';
import { ProjectsPersistenceModule } from './projects-persistence.module';

/** Project use cases that other features run as well, without pulling in the project routes. */
@Module({
	imports: [
		AuditLogRecorderModule,
		ClockModule,
		AccessControlModule,
		NamespacesApplicationModule,
		ProjectsPersistenceModule,
	],
	providers: [
		{ provide: PROJECT_CREATOR, useExisting: CreateProjectUseCase },
		CreateProjectUseCase,
	],
	exports: [PROJECT_CREATOR, CreateProjectUseCase],
})
export class ProjectsApplicationModule {}
