import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { AuditAction } from './types/audit-action.type';
import type { AuditActorState } from './types/audit-actor-state.interface';
import type { AuditEventState } from './types/audit-event-state.interface';
import type { AuditSubjectState } from './types/audit-subject-state.interface';

interface CreateAuditEventInput {
	readonly id: EntityId;
	/** Null for events about the instance itself, such as accounts and teams. */
	readonly projectId: EntityId | null;
	readonly action: AuditAction;
	readonly actor?: AuditActorState;
	readonly subject: AuditSubjectState;
	readonly summary: string;
	readonly metadata?: Readonly<Record<string, unknown>>;
	readonly occurredAt: Date;
}

/**
 * Immutable audit event aggregate. Audit events are append-only: corrections must be represented by
 * later events rather than mutating existing history.
 */
export class AuditEvent {
	private constructor(private readonly state: AuditEventState) {}

	static create(input: CreateAuditEventInput): AuditEvent {
		return new AuditEvent({
			id: input.id,
			projectId: input.projectId,
			action: input.action,
			actor: input.actor ?? { type: 'anonymous', displayName: 'Anonymous' },
			subject: input.subject,
			summary: input.summary,
			metadata: input.metadata ?? {},
			occurredAt: input.occurredAt,
		});
	}

	toState(): AuditEventState {
		return this.state;
	}

	get id(): EntityId {
		return this.state.id;
	}

	get projectId(): EntityId | null {
		return this.state.projectId;
	}

	get occurredAt(): Date {
		return this.state.occurredAt;
	}
}
