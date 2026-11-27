import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';

export interface BearerTokenResolver {
	/** Null when the token is unknown, expired or belongs to a disabled account. */
	resolveBearerToken(token: string): Promise<AuthenticatedActor | null>;
}
