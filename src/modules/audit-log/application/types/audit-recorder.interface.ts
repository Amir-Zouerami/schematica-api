import type { RecordAuditEventCommand } from '@/modules/audit-log/application/types/record-audit-event.command';
import type { AuditEvent } from '@/modules/audit-log/domain/audit-event.entity';

/** Writes one entry of the audit trail. */
export interface AuditRecorder {
	execute(command: RecordAuditEventCommand): Promise<AuditEvent>;
}
