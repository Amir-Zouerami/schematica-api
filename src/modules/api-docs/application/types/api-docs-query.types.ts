import type { ApiDocsMethod } from '@/modules/api-docs/domain/types/api-docs-method.type';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Base project-scoped docs query requiring an authenticated actor. */
export interface ApiDocsProjectQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
}

/** Query for reading one operation in the read-only docs viewer. */
export interface ApiDocsOperationQuery extends ApiDocsProjectQuery {
	readonly path: string;
	readonly method: ApiDocsMethod;
}

/** Query for reading one component schema in the read-only docs viewer. */
export interface ApiDocsSchemaQuery extends ApiDocsProjectQuery {
	readonly name: string;
}

/** Query for full-text-ish docs search. */
export interface ApiDocsSearchQuery extends ApiDocsProjectQuery {
	readonly query: string;
	readonly limit: number;
}
