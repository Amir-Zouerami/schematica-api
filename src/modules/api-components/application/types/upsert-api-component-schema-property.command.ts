import type { ApiComponentSchemaPropertyWriteInput } from '@/modules/api-components/domain/types/api-component-schema-property-write.input';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Command for creating or replacing one property inside a reusable component schema. */
export interface UpsertApiComponentSchemaPropertyCommand extends ApiComponentSchemaPropertyWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
}
