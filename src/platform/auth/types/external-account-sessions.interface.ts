import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { LocalAuthSessionResult } from './local-auth-session-result.interface';
import type { LocalAuthSystemRole } from './local-auth-system-role.type';
import type { PublicAuthUser } from './public-auth-user.interface';

/** Accounts for people another system identifies. */
export interface ExternalAccountSessions {
	hasAccounts(): Promise<boolean>;
	createUser(input: {
		readonly email: string;
		readonly displayName: string;
		readonly password: string;
		readonly systemRole: LocalAuthSystemRole;
	}): Promise<PublicAuthUser>;
	/** Null when the account may not sign in. */
	openSession(userId: EntityId): Promise<LocalAuthSessionResult | null>;
}
