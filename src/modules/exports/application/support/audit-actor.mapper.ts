import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { AuditActorState } from '@/modules/audit-log/domain/types/audit-actor-state.interface';

/** Converts request actor context into the stable audit actor snapshot for export history. */
export function toAuditActor(actor: AuthenticatedActor): AuditActorState {
	return {
		type: 'user',
		id: actor.userId,
		displayName: actor.displayName,
	};
}
