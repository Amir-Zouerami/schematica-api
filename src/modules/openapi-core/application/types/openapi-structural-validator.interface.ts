import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { OpenApiValidationReport } from './openapi-validation-report.interface';

/**
 * Structural validation answers whether a document is usable OpenAPI. Style linting is intentionally
 * separate so imported real-world documents are not rejected merely for naming or documentation style.
 */
export interface OpenApiStructuralValidator {
	validate(document: OpenApiJsonObject): OpenApiValidationReport;
}
