import type { AuditAction } from '@/modules/audit-log/domain/types/audit-action.type';
import type { AuditActorState } from '@/modules/audit-log/domain/types/audit-actor-state.interface';
import type { AuditSubjectState } from '@/modules/audit-log/domain/types/audit-subject-state.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Command used by application use-cases to append audit history without depending on HTTP, storage,
 * or authentication implementations. Actor is optional until the auth module exists.
 */
export interface RecordAuditEventCommand {
	/** Null for events about the instance itself, such as accounts and teams. */
	readonly projectId: EntityId | null;
	readonly action: AuditAction;
	readonly actor?: AuditActorState;
	readonly subject: AuditSubjectState;
	readonly summary: string;
	readonly metadata?: Readonly<Record<string, unknown>>;
}
