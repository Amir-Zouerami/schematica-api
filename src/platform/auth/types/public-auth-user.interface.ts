import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { LocalAuthSystemRole } from './local-auth-system-role.type';
import type { LocalAuthUserStatus } from './local-auth-user-state.interface';

export interface PublicAuthUser {
	readonly id: EntityId;
	readonly email: string;
	readonly displayName: string;
	readonly status: LocalAuthUserStatus;
	readonly systemRole: LocalAuthSystemRole;
	readonly createdAt: string;
	readonly updatedAt: string;
	readonly lastLoginAt: string | null;
	readonly hasPicture: boolean;
	readonly emailVerified: boolean;
}
