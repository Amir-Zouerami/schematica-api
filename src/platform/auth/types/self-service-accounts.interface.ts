import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ChangeCurrentAuthPasswordResult } from './change-current-auth-password-result.interface';
import type { ChangeCurrentAuthPasswordInput } from './change-current-auth-password.input';
import type { LocalAuthApiTokenResult } from './local-auth-api-token-result.interface';
import type { LocalAuthSessionResult } from './local-auth-session-result.interface';
import type { PublicAuthApiToken } from './public-auth-api-token.interface';
import type { PublicAuthSession } from './public-auth-session.interface';
import type { PublicAuthUser } from './public-auth-user.interface';
import type { SignUpOptions } from './sign-up-options.interface';
import type { UpdateCurrentAuthUserInput } from './update-current-auth-user.input';

/** What people can do with their own account. */
export interface SelfServiceAccounts {
	signUpOptions(): Promise<SignUpOptions>;
	register(input: {
		readonly email: string;
		readonly displayName: string;
		readonly password: string;
	}): Promise<LocalAuthSessionResult>;
	login(input: {
		readonly email: string;
		readonly password: string;
	}): Promise<LocalAuthSessionResult>;
	getUser(actor: AuthenticatedActor): Promise<PublicAuthUser>;
	updateCurrentUser(
		actor: AuthenticatedActor,
		input: UpdateCurrentAuthUserInput,
	): Promise<PublicAuthUser>;
	changeCurrentPassword(
		actor: AuthenticatedActor,
		input: ChangeCurrentAuthPasswordInput,
	): Promise<ChangeCurrentAuthPasswordResult>;
	listSessions(actor: AuthenticatedActor): Promise<readonly PublicAuthSession[]>;
	revokeSession(actor: AuthenticatedActor, sessionId: EntityId): Promise<PublicAuthSession>;
	revokeBearerToken(token: string): Promise<boolean>;
	createApiToken(
		actor: AuthenticatedActor,
		input: { readonly name: string; readonly expiresAt?: string | null },
	): Promise<LocalAuthApiTokenResult>;
	listApiTokens(actor: AuthenticatedActor): Promise<readonly PublicAuthApiToken[]>;
	revokeApiToken(actor: AuthenticatedActor, apiTokenId: EntityId): Promise<PublicAuthApiToken>;
}
