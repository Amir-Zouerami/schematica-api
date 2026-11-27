import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export const projectListScopes = ['mine', 'all'] as const;
export type ProjectListScope = (typeof projectListScopes)[number];

export interface ListProjectsQuery extends PaginationInput {
	readonly actorUserId: EntityId;
	readonly actor?: AuthenticatedActor;
	/** `all` lists every project of the instance and is for administrators. */
	readonly scope?: ProjectListScope;
}
