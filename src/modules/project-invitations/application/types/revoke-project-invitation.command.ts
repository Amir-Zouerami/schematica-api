import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface RevokeProjectInvitationCommand {
	readonly projectId: EntityId;
	readonly invitationId: EntityId;
	readonly actor: AuthenticatedActor;
}
