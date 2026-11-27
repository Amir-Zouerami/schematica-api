import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ProjectRole } from './project-role.type';

/** Access that is not a direct membership: what teams are given and who is shut out. */
export interface ProjectGrants {
	readonly teams: readonly { readonly teamId: EntityId; readonly role: ProjectRole }[];
	readonly deniedUserIds: readonly EntityId[];
}
