import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Editor-facing OpenAPI Security Requirement Object with stable array index metadata. */
export interface ApiSecurityRequirementState {
	readonly index: number;
	readonly schemeNames: readonly string[];
	readonly rawRequirement: OpenApiJsonObject;
}
