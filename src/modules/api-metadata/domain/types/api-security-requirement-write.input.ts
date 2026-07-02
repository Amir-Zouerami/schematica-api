import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Write input for one OpenAPI Security Requirement Object. */
export interface ApiSecurityRequirementWriteInput {
	readonly index?: number | null;
	readonly rawRequirement: OpenApiJsonObject;
}
