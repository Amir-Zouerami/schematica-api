import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiComponentSchemaWriteInput } from '@/modules/api-components/domain/types/api-component-schema-write.input';

/** Command for creating or replacing one reusable component schema. */
export interface UpsertApiComponentSchemaCommand extends ApiComponentSchemaWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
}
