import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';

import { AUDIT_RECORDER } from './application/tokens/audit-log.tokens';
import { RecordAuditEventUseCase } from './application/use-cases/record-audit-event.use-case';
import { AuditLogPersistenceModule } from './audit-log-persistence.module';

/** Writing to the audit trail, without the routes that read it. */
@Module({
	imports: [AuditLogPersistenceModule, ClockModule],
	providers: [
		RecordAuditEventUseCase,
		{ provide: AUDIT_RECORDER, useExisting: RecordAuditEventUseCase },
	],
	exports: [AUDIT_RECORDER],
})
export class AuditLogRecorderModule {}
