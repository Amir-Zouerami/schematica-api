import type { AuthenticatedActor } from './authenticated-actor.interface';

/** The administrator making the current request; anyone else is refused. */
export interface CurrentAdminProvider {
	getRequiredAdminActor(): Promise<AuthenticatedActor>;
}
