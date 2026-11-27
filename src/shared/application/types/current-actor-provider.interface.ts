import type { AuthenticatedActor } from './authenticated-actor.interface';

/** Who is making the current request. */
export interface CurrentActorProvider {
	getRequiredActor(): AuthenticatedActor;
}
