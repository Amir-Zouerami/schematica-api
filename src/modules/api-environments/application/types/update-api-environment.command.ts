import type { ApiEnvironmentWriteInput } from '@/modules/api-environments/domain/types/api-environment-write.input';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface UpdateApiEnvironmentCommand extends ApiEnvironmentWriteInput {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
	readonly environmentId: EntityId;
	/** The state the caller was editing. */
	readonly expectedEtag: string;
}
