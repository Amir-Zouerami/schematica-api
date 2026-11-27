import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { ApiEnvironmentsPersistenceModule } from './api-environments-persistence.module';
import { CreateApiEnvironmentUseCase } from './application/use-cases/create-api-environment.use-case';
import { DeleteApiEnvironmentUseCase } from './application/use-cases/delete-api-environment.use-case';
import { GetApiEnvironmentUseCase } from './application/use-cases/get-api-environment.use-case';
import { ListApiEnvironmentsUseCase } from './application/use-cases/list-api-environments.use-case';
import { UpdateApiEnvironmentUseCase } from './application/use-cases/update-api-environment.use-case';
import { ApiEnvironmentsController } from './presentation/api-environments.controller';

/**
 * Project API environment module. It owns variable sets used by generated clients and collection
 * exports while keeping actual request execution out of scope for this backend slice.
 */
@Module({
	imports: [
		ClockModule,
		IdentityModule,
		AccessControlModule,
		AuditLogModule,
		ApiEnvironmentsPersistenceModule,
	],
	controllers: [ApiEnvironmentsController],
	providers: [
		ListApiEnvironmentsUseCase,
		GetApiEnvironmentUseCase,
		CreateApiEnvironmentUseCase,
		UpdateApiEnvironmentUseCase,
		DeleteApiEnvironmentUseCase,
	],
})
export class ApiEnvironmentsModule {}
