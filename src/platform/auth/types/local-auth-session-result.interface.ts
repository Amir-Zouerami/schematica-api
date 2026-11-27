import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { PublicAuthUser } from './public-auth-user.interface';

export interface LocalAuthSessionResult {
	readonly accessToken: string;
	readonly expiresAt: string;
	readonly user: PublicAuthUser;
	readonly sessionId: EntityId;
}
