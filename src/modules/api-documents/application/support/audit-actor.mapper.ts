import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { AuditActorState } from '@/modules/audit-log/domain/types/audit-actor-state.interface';

/**
 * Converts the request actor into the denormalized audit snapshot stored with API document edits.
 * The audit log deliberately stores only the stable actor fields it owns, not transport identity
 * fields such as email or source that belong to the temporary alpha identity adapter.
 */
export function toAuditActor(actor: AuthenticatedActor): AuditActorState {
	return {
		type: 'user',
		id: actor.userId,
		displayName: actor.displayName,
	};
}
