import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { AuditAction } from './audit-action.type';
import type { AuditActorState } from './audit-actor-state.interface';
import type { AuditSubjectState } from './audit-subject-state.interface';

/**
 * Stored audit event state. Metadata is deliberately JSON-like and shallow at the contract level;
 * concrete database adapters can later persist it as JSONB or text without touching use-cases.
 */
export interface AuditEventState {
	readonly id: EntityId;
	/** Null for events about the instance itself, such as accounts and teams. */
	readonly projectId: EntityId | null;
	readonly action: AuditAction;
	readonly actor: AuditActorState;
	readonly subject: AuditSubjectState;
	readonly summary: string;
	readonly metadata: Readonly<Record<string, unknown>>;
	readonly occurredAt: Date;
}
