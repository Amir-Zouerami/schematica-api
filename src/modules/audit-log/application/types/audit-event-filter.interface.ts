import type { AuditAction } from '@/modules/audit-log/domain/types/audit-action.type';

export interface AuditEventFilter {
	readonly actorId?: string;
	readonly action?: AuditAction;
	/** Matches the subject of the event or the project it happened in. */
	readonly targetId?: string;
}
