import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface NamespaceMemberState {
	readonly userId: EntityId;
	readonly role: ProjectRole;
}

export interface NamespaceTeamState {
	readonly teamId: EntityId;
	readonly role: ProjectRole;
}

export interface NamespaceState {
	readonly id: EntityId;
	readonly name: string;
	readonly description: string | null;
	/** Whether every member of the instance may create projects here, not only people with a role. */
	readonly openCreation: boolean;
	readonly members: readonly NamespaceMemberState[];
	readonly teams: readonly NamespaceTeamState[];
	readonly createdAt: Date;
	readonly updatedAt: Date;
}
