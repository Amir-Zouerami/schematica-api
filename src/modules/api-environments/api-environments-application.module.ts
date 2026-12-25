import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { ApiEnvironmentsPersistenceModule } from './api-environments-persistence.module';
import { API_ENVIRONMENT_CREATOR } from './application/tokens/api-environments.tokens';
import { CreateApiEnvironmentUseCase } from './application/use-cases/create-api-environment.use-case';

/** Creating an environment, for features that do it as well, without pulling in the routes. */
@Module({
	imports: [ClockModule, AccessControlModule, AuditLogModule, ApiEnvironmentsPersistenceModule],
	providers: [
		CreateApiEnvironmentUseCase,
		{ provide: API_ENVIRONMENT_CREATOR, useExisting: CreateApiEnvironmentUseCase },
	],
	exports: [API_ENVIRONMENT_CREATOR, CreateApiEnvironmentUseCase],
})
export class ApiEnvironmentsApplicationModule {}
