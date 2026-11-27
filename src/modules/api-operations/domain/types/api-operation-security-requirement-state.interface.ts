import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiOperationMethod } from './api-operation-method.type';

/** Operation-level OpenAPI Security Requirement Object with stable array index metadata. */
export interface ApiOperationSecurityRequirementState {
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly index: number;
	readonly schemeNames: readonly string[];
	readonly rawRequirement: OpenApiJsonObject;
}
