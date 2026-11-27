import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { SystemRole } from './system-role.type';

/** What application code may know about an account. Credentials never leave the platform layer. */
export interface Account {
	readonly id: EntityId;
	readonly email: string;
	readonly displayName: string;
	readonly status: 'active' | 'disabled';
	readonly systemRole: SystemRole;
	readonly hasPicture: boolean;
}
