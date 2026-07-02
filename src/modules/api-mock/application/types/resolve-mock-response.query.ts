import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface ResolveMockResponseQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly method: string;
	readonly requestPath: string;
	readonly query: Readonly<Record<string, string | readonly string[] | undefined>>;
	readonly headers: Readonly<Record<string, string | readonly string[] | undefined>>;
}
