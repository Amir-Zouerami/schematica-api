import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface AcceptProjectInvitationCommand {
	readonly invitationId: EntityId;
	readonly actor: AuthenticatedActor;
}
