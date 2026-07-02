import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';

export interface ListMyProjectInvitationsQuery {
	readonly actor: AuthenticatedActor;
}
