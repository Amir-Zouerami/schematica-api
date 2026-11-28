import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { LocalAuthSystemRole } from './local-auth-system-role.type';

export type LocalAuthUserStatus = 'active' | 'disabled';

export interface LocalAuthUserState {
	readonly id: EntityId;
	readonly email: string;
	readonly displayName: string;
	readonly passwordHash: string;
	readonly passwordSalt: string;
	readonly status: LocalAuthUserStatus;
	readonly systemRole?: LocalAuthSystemRole;
	readonly createdAt: string;
	readonly updatedAt: string;
	readonly lastLoginAt: string | null;
	/** Absent while nothing shows the address belongs to this account. */
	readonly emailVerifiedAt?: string;
	readonly pictureKey?: string;
	readonly pictureType?: string;
}
