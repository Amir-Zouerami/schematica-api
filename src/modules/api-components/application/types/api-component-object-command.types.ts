import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { ApiComponentObjectKind } from '@/modules/api-components/domain/types/api-component-object-kind.type';
import type { ApiComponentObjectState } from '@/modules/api-components/domain/types/api-component-object-state.interface';

export interface UpsertApiComponentObjectCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly kind: ApiComponentObjectKind;
	readonly name: string;
	readonly rawComponent: OpenApiJsonObject;
}

export interface UpsertApiComponentObjectResult {
	readonly component: ApiComponentObjectState;
	readonly revision: number;
}

export interface DeleteApiComponentObjectCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly kind: ApiComponentObjectKind;
	readonly name: string;
}

export interface DeleteApiComponentObjectResult {
	readonly deleted: true;
	readonly revision: number;
}
