import type { ApiComponentObjectKind } from '@/modules/api-components/domain/types/api-component-object-kind.type';
import type { ApiComponentObjectState } from '@/modules/api-components/domain/types/api-component-object-state.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface ListApiComponentObjectsQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly kind: ApiComponentObjectKind;
}

export interface ListApiComponentObjectsResult {
	readonly components: readonly ApiComponentObjectState[];
	readonly revision: number;
}

export interface GetApiComponentObjectQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly kind: ApiComponentObjectKind;
	readonly name: string;
}

export interface GetApiComponentObjectResult {
	readonly component: ApiComponentObjectState;
	readonly revision: number;
}
