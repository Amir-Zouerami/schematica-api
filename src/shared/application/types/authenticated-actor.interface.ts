import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { SystemRole } from './system-role.type';

/**
 * Transport-neutral identity snapshot for the user currently executing a use-case. It intentionally
 * carries stable identity metadata only; project permissions are still resolved by access-control
 * use-cases, while the system role is reserved for instance-wide admin endpoints.
 */
export interface AuthenticatedActor {
	readonly userId: EntityId;
	readonly displayName: string;
	readonly email: string | null;
	readonly systemRole: SystemRole;
	readonly source:
		| 'development-header'
		| 'trusted-proxy'
		| 'local-session'
		| 'local-api-token'
		| 'system';
}
