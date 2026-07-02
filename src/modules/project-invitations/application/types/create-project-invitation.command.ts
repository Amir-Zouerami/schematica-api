import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';

export interface CreateProjectInvitationCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly email: string;
	readonly role: ProjectRole;
}
