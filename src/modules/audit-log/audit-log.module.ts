import { Module } from '@nestjs/common';

import { AdminAccessModule } from '@/modules/admin/admin-access.module';
import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { ListAuditEventsUseCase } from './application/use-cases/list-audit-events.use-case';
import { ListInstanceAuditEventsUseCase } from './application/use-cases/list-instance-audit-events.use-case';
import { AuditLogPersistenceModule } from './audit-log-persistence.module';
import { AuditLogRecorderModule } from './audit-log-recorder.module';
import { AuditLogController } from './presentation/audit-log.controller';
import { InstanceAuditController } from './presentation/instance-audit.controller';

/**
 * Audit module composition root. Read routes depend on project authorization, while the append-only
 * repository binding lives in a persistence submodule to avoid feature-module cycles.
 */
@Module({
	imports: [
		AuditLogRecorderModule,
		AdminAccessModule,
		AccessControlModule,
		AuditLogPersistenceModule,
		ClockModule,
		IdentityModule,
		ProjectsPersistenceModule,
	],
	controllers: [AuditLogController, InstanceAuditController],
	providers: [ListAuditEventsUseCase, ListInstanceAuditEventsUseCase],
	exports: [AuditLogRecorderModule],
})
export class AuditLogModule {}
