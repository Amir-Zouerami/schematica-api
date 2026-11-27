import type { AuditEvent } from '@/modules/audit-log/domain/audit-event.entity';
import type { PaginatedResult, PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { AuditEventFilter } from './audit-event-filter.interface';

/**
 * Persistence port for audit history. Implementations must preserve append order and avoid mutating
 * previous event payloads after they are written.
 */
export interface AuditEventRepository {
	append(event: AuditEvent): Promise<void>;
	listAll(filter: AuditEventFilter, input: PaginationInput): Promise<PaginatedResult<AuditEvent>>;
	listByProjectId(
		projectId: EntityId,
		input: PaginationInput,
	): Promise<PaginatedResult<AuditEvent>>;
}
