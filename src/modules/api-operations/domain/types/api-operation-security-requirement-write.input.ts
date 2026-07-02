import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Write input for one operation-level Security Requirement Object. */
export interface ApiOperationSecurityRequirementWriteInput {
	readonly index?: number | null;
	readonly rawRequirement: OpenApiJsonObject;
}
