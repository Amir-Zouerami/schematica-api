import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Actor snapshot recorded with an audit event. It is denormalized on purpose so future user/team
 * changes do not rewrite the historical meaning of who triggered a change.
 */
export interface AuditActorState {
	readonly type: 'anonymous' | 'system' | 'user';
	readonly id?: EntityId;
	readonly displayName?: string;
}
