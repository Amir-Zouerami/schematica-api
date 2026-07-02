import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiComponentExampleWriteInput } from '@/modules/api-components/domain/types/api-component-example-write.input';

/** Command for creating or replacing one reusable component example. */
export interface UpsertApiComponentExampleCommand extends ApiComponentExampleWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
}
