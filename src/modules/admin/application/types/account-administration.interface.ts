import type { AuthCredentialMaintenanceResult } from '@/platform/auth/types/auth-credential-maintenance-result.interface';
import type { PublicAuthUser } from '@/platform/auth/types/public-auth-user.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { SystemRole } from '@/shared/application/types/system-role.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface AccountAdministration {
	listUsers(): Promise<readonly PublicAuthUser[]>;
	pruneInactiveCredentials(): Promise<AuthCredentialMaintenanceResult>;
	createUser(input: {
		readonly email: string;
		readonly displayName: string;
		readonly password: string;
		readonly systemRole: SystemRole;
	}): Promise<PublicAuthUser>;
	updateUserAdministration(input: {
		readonly actor: AuthenticatedActor;
		readonly userId: EntityId;
		readonly status?: 'active' | 'disabled';
		readonly systemRole?: SystemRole;
		readonly displayName?: string;
		readonly emailVerified?: true;
	}): Promise<PublicAuthUser>;
	resetPassword(userId: EntityId, newPassword: string): Promise<PublicAuthUser>;
}
