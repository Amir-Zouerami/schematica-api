import { Module } from '@nestjs/common';

import { AdminAccessModule } from '@/modules/admin/admin-access.module';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { ListAuditEventsUseCase } from './application/use-cases/list-audit-events.use-case';
import { ListInstanceAuditEventsUseCase } from './application/use-cases/list-instance-audit-events.use-case';
import { RecordAuditEventUseCase } from './application/use-cases/record-audit-event.use-case';
import { AuditLogPersistenceModule } from './audit-log-persistence.module';
import { AuditLogController } from './presentation/audit-log.controller';
import { InstanceAuditController } from './presentation/instance-audit.controller';

/**
 * Audit module composition root. Read routes depend on project authorization, while the append-only
 * repository binding lives in a persistence submodule to avoid feature-module cycles.
 */
@Module({
	imports: [
		AdminAccessModule,
		AccessControlModule,
		AuditLogPersistenceModule,
		ClockModule,
		IdentityModule,
		ProjectsPersistenceModule,
	],
	controllers: [AuditLogController, InstanceAuditController],
	providers: [
		{ provide: AUDIT_RECORDER, useExisting: RecordAuditEventUseCase },
		RecordAuditEventUseCase,
		ListAuditEventsUseCase,
		ListInstanceAuditEventsUseCase,
	],
	exports: [AUDIT_RECORDER],
})
export class AuditLogModule {}
