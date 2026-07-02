import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { AuditActorState } from '@/modules/audit-log/domain/types/audit-actor-state.interface';

/** Converts the current actor into the denormalized audit actor contract. */
export function toAuditActorState(actor: AuthenticatedActor): AuditActorState {
	return {
		type: 'user',
		id: actor.userId,
		displayName: actor.displayName,
	};
}
