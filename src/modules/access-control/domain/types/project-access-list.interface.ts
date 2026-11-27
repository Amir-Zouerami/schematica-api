import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ProjectGrants } from './project-grants.interface';
import type { ProjectRole } from './project-role.type';

/** Everyone who has been given or refused access to a project. */
export interface ProjectAccessList extends ProjectGrants {
	readonly members: readonly { readonly userId: EntityId; readonly role: ProjectRole }[];
}
