import type { PaginatedResult } from '@/shared/application/types/pagination.type';
import type { AuditEvent } from '@/modules/audit-log/domain/audit-event.entity';

/** Project-scoped audit event page. */
export type ListAuditEventsResult = PaginatedResult<AuditEvent>;
