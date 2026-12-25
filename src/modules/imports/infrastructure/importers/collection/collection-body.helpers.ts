import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ImportedParameter } from './types/imported-http-operation.interface';

import { maybeParseJson } from './import-json.helpers';

export function inferMediaType(raw: string): string {
	const parsed = maybeParseJson(raw);
	return typeof parsed === 'string' ? 'text/plain' : 'application/json';
}

export function inferJsonSchema(value: OpenApiJsonValue): OpenApiJsonObject {
	if (value === null) return { nullable: true };
	if (Array.isArray(value)) return { type: 'array', items: inferJsonSchema(value[0] ?? null) };
	if (typeof value === 'object') {
		const properties: Record<string, OpenApiJsonObject> = {};
		for (const [key, child] of Object.entries(value)) {
			properties[key] = inferJsonSchema(child);
		}
		return { type: 'object', properties, additionalProperties: false };
	}
	return { type: typeof value };
}

export function buildObjectExample(parameters: readonly ImportedParameter[]): OpenApiJsonObject {
	const grouped = new Map<string, string[]>();
	for (const parameter of parameters) {
		grouped.set(parameter.name, [...(grouped.get(parameter.name) ?? []), parameter.example]);
	}

	const output: Record<string, OpenApiJsonValue> = {};
	for (const [name, values] of grouped.entries()) {
		output[name] = values.length > 1 ? values : (values[0] ?? '');
	}
	return output;
}

export function buildObjectSchema(
	parameters: readonly ImportedParameter[],
	binaryFieldNames: ReadonlySet<string> = new Set(),
): OpenApiJsonObject {
	const grouped = new Map<string, number>();
	for (const parameter of parameters) {
		grouped.set(parameter.name, (grouped.get(parameter.name) ?? 0) + 1);
	}

	const properties: Record<string, OpenApiJsonObject> = {};
	for (const [name, count] of grouped.entries()) {
		properties[name] = binaryFieldNames.has(name)
			? { type: 'string', format: 'binary' }
			: count > 1
				? { type: 'array', items: { type: 'string' } }
				: { type: 'string' };
	}

	return { type: 'object', properties, additionalProperties: false };
}

export function isReservedHeader(name: string): boolean {
	return ['accept', 'content-type', 'authorization', 'cookie'].includes(name.toLowerCase());
}
