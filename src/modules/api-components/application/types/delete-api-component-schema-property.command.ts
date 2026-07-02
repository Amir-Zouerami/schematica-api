import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Command for deleting one property inside a reusable component schema. */
export interface DeleteApiComponentSchemaPropertyCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly schemaName: string;
	readonly propertyName: string;
}
