import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ProjectGrants } from './project-grants.interface';
import type { ProjectRole } from './project-role.type';

/** What the namespace a project is in gives people, until the project gives them access of its own. */
export interface InheritedAccess {
	readonly namespaceId: EntityId;
	readonly namespaceName: string;
	readonly members: readonly { readonly userId: EntityId; readonly role: ProjectRole }[];
	readonly teams: readonly { readonly teamId: EntityId; readonly role: ProjectRole }[];
}

/** Everyone who has been given or refused access to a project. */
export interface ProjectAccessList extends ProjectGrants {
	readonly members: readonly { readonly userId: EntityId; readonly role: ProjectRole }[];
}

/** The access list together with the namespace access that applies beneath it. */
export interface ProjectAccessView extends ProjectAccessList {
	readonly inherited: InheritedAccess;
}
