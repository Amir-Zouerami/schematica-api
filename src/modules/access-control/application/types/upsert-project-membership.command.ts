import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Command for granting or changing a direct project membership. */
export interface UpsertProjectMembershipCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly targetUserId: EntityId;
	readonly role: ProjectRole;
}
