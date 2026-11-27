import type { AuditActorState } from '@/modules/audit-log/domain/types/audit-actor-state.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';

export function toAuditActor(actor: AuthenticatedActor): AuditActorState {
	return {
		type: 'user',
		id: actor.userId,
		displayName: actor.displayName,
	};
}
