import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface MarkProjectNotificationsReadCommand {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
}
