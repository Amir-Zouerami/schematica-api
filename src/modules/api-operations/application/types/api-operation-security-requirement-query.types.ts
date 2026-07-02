import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationSecurityRequirementState } from '@/modules/api-operations/domain/types/api-operation-security-requirement-state.interface';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';

export interface ListApiOperationSecurityRequirementsQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly path: string;
	readonly method: ApiOperationMethod;
}

export interface ListApiOperationSecurityRequirementsResult {
	readonly requirements: readonly ApiOperationSecurityRequirementState[];
	readonly revision: number;
}

export interface GetApiOperationSecurityRequirementQuery extends ListApiOperationSecurityRequirementsQuery {
	readonly index: number;
}

export interface GetApiOperationSecurityRequirementResult {
	readonly requirement: ApiOperationSecurityRequirementState;
	readonly revision: number;
}
