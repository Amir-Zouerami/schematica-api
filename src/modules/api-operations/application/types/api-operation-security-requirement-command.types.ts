import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiOperationSecurityRequirementState } from '@/modules/api-operations/domain/types/api-operation-security-requirement-state.interface';
import type { ApiOperationSecurityRequirementWriteInput } from '@/modules/api-operations/domain/types/api-operation-security-requirement-write.input';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface UpsertApiOperationSecurityRequirementCommand extends ApiOperationSecurityRequirementWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
}

export interface UpsertApiOperationSecurityRequirementResult {
	readonly requirement: ApiOperationSecurityRequirementState;
	readonly revision: number;
}

export interface DeleteApiOperationSecurityRequirementCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly index: number;
}

export interface DeleteApiOperationSecurityRequirementResult {
	readonly deleted: true;
	readonly revision: number;
}
