import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { Result } from '@/shared/domain/result';

import type { OpenApiParseFailure } from './openapi-parse-failure.interface';

/**
 * Importer-facing parser contract. Each concrete parser handles one external syntax and returns a
 * plain JSON object before any persistence or style linting is allowed to happen.
 */
export interface OpenApiParser {
	parse(content: string): Result<OpenApiJsonObject, OpenApiParseFailure>;
}
