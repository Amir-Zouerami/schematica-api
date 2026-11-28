import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Command for removing a direct project membership. */
export interface DeleteProjectMembershipCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly targetUserId: EntityId;
}
