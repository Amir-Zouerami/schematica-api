import { Injectable } from '@nestjs/common';
import { parse } from 'yaml';

import type { OpenApiParseFailure } from '@/modules/openapi-core/application/types/openapi-parse-failure.interface';
import type { OpenApiParser } from '@/modules/openapi-core/application/types/openapi-parser.interface';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { failure, type Result, success } from '@/shared/domain/result';
import { isWithinJsonNesting, jsonNestingRefusal } from '@/shared/utils/json-nesting';

/**
 * YAML parser for OpenAPI documents. It converts parsed YAML into the same JSON-compatible shape as
 * JSON imports, rejecting YAML-specific runtime values so downstream OpenAPI logic never sees dates,
 * maps, sets, functions, or other non-JSON values.
 */
@Injectable()
export class YamlOpenApiParserService implements OpenApiParser {
	parse(content: string): Result<OpenApiJsonObject, OpenApiParseFailure> {
		try {
			const parsed = parse(content) as unknown;
			// Asked before anything recurses into it: anchors can make a value contain itself.
			if (!isWithinJsonNesting(parsed)) {
				return failure({ code: 'OPENAPI_PARSE_FAILED', message: jsonNestingRefusal });
			}
			const json = toOpenApiJsonValue(parsed, '$');

			if (!json.ok) return failure(json.error);

			if (!isOpenApiJsonObject(json.value)) {
				return failure({
					code: 'OPENAPI_PARSE_FAILED',
					message: 'The OpenAPI YAML document root must be an object.',
				});
			}

			return success(json.value);
		} catch (error) {
			return failure({
				code: 'OPENAPI_PARSE_FAILED',
				message: error instanceof Error ? error.message : 'Invalid YAML document.',
			});
		}
	}
}

function toOpenApiJsonValue(
	value: unknown,
	path: string,
): Result<OpenApiJsonValue, OpenApiParseFailure> {
	if (value === null || typeof value === 'string' || typeof value === 'boolean')
		return success(value);

	if (typeof value === 'number') {
		if (Number.isFinite(value)) return success(value);
		return failure({
			code: 'OPENAPI_PARSE_FAILED',
			message: `YAML value at ${path} is not a finite JSON number.`,
		});
	}

	if (Array.isArray(value)) {
		const items: OpenApiJsonValue[] = [];
		for (let index = 0; index < value.length; index += 1) {
			const item = toOpenApiJsonValue(value[index], `${path}[${index}]`);
			if (!item.ok) return item;
			items.push(item.value);
		}

		return success(items);
	}

	if (isPlainRecord(value)) {
		const output: Record<string, OpenApiJsonValue> = {};
		for (const [key, child] of Object.entries(value)) {
			const converted = toOpenApiJsonValue(child, `${path}.${key}`);
			if (!converted.ok) return converted;
			output[key] = converted.value;
		}

		return success(output);
	}

	return failure({
		code: 'OPENAPI_PARSE_FAILED',
		message: `YAML value at ${path} is not JSON-compatible.`,
	});
}

function isOpenApiJsonObject(value: OpenApiJsonValue): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
	const prototype = Object.getPrototypeOf(value) as unknown;
	return prototype === Object.prototype || prototype === null;
}
