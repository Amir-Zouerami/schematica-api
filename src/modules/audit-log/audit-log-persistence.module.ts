import { Module } from '@nestjs/common';

import { AUDIT_EVENT_REPOSITORY } from './application/tokens/audit-log.tokens';
import { JsonFileAuditEventRepository } from './infrastructure/repositories/json-file-audit-event.repository';

/** Append-only audit repository binding reused by audit routes and derived activity feeds. */
@Module({
	providers: [
		{
			provide: AUDIT_EVENT_REPOSITORY,
			useClass: JsonFileAuditEventRepository,
		},
	],
	exports: [AUDIT_EVENT_REPOSITORY],
})
export class AuditLogPersistenceModule {}
