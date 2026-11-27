import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { ListAuditEventsUseCase } from './application/use-cases/list-audit-events.use-case';
import { RecordAuditEventUseCase } from './application/use-cases/record-audit-event.use-case';
import { AuditLogPersistenceModule } from './audit-log-persistence.module';
import { AuditLogController } from './presentation/audit-log.controller';

/**
 * Audit module composition root. Read routes depend on project authorization, while the append-only
 * repository binding lives in a persistence submodule to avoid feature-module cycles.
 */
@Module({
	imports: [
		AccessControlModule,
		AuditLogPersistenceModule,
		ClockModule,
		IdentityModule,
		ProjectsPersistenceModule,
	],
	controllers: [AuditLogController],
	providers: [RecordAuditEventUseCase, ListAuditEventsUseCase],
	exports: [RecordAuditEventUseCase],
})
export class AuditLogModule {}
