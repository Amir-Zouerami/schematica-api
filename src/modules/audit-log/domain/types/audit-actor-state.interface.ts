import type { EntityId } from '@/shared/domain/types/entity-id.type';

export const auditActorTypes = ['anonymous', 'system', 'user'] as const;

export type AuditActorType = (typeof auditActorTypes)[number];

/**
 * Actor snapshot recorded with an audit event. It is denormalized on purpose so future user/team
 * changes do not rewrite the historical meaning of who triggered a change.
 */
export interface AuditActorState {
	readonly type: AuditActorType;
	readonly id?: EntityId;
	readonly displayName?: string;
}
