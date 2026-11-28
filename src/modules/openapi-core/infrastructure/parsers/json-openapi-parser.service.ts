import { Injectable } from '@nestjs/common';

import type { OpenApiParseFailure } from '@/modules/openapi-core/application/types/openapi-parse-failure.interface';
import type { OpenApiParser } from '@/modules/openapi-core/application/types/openapi-parser.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { failure, type Result, success } from '@/shared/domain/result';
import { isWithinJsonNesting, jsonNestingRefusal } from '@/shared/utils/json-nesting';

/**
 * JSON parser for the first import path. YAML is intentionally not hidden here; it should be added as
 * a separate plugin so syntax-specific errors and dependencies stay isolated.
 */
@Injectable()
export class JsonOpenApiParserService implements OpenApiParser {
	parse(content: string): Result<OpenApiJsonObject, OpenApiParseFailure> {
		try {
			const parsed = JSON.parse(content) as unknown;

			if (!this.isJsonObject(parsed)) {
				return failure({
					code: 'OPENAPI_PARSE_FAILED',
					message: 'The OpenAPI document root must be a JSON object.',
				});
			}

			if (!isWithinJsonNesting(parsed)) {
				return failure({ code: 'OPENAPI_PARSE_FAILED', message: jsonNestingRefusal });
			}

			return success(parsed);
		} catch (error) {
			return failure({
				code: 'OPENAPI_PARSE_FAILED',
				message: error instanceof Error ? error.message : 'Invalid JSON document.',
			});
		}
	}

	private isJsonObject(value: unknown): value is OpenApiJsonObject {
		return typeof value === 'object' && value !== null && !Array.isArray(value);
	}
}
