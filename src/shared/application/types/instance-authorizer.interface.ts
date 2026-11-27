import type { AuthenticatedActor } from './authenticated-actor.interface';

/** Refuses anyone who does not administer this instance. */
export interface InstanceAuthorizer {
	requireAdmin(actor: AuthenticatedActor): Promise<void>;
}
