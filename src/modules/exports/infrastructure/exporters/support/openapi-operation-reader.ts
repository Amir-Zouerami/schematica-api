import type { ExportSelectedOperationState } from '@/modules/exports/domain/types/export-selected-operation-state.interface';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';

import type { OpenApiOperationEntry } from '../types/openapi-operation-entry.interface';

const httpMethods = new Set<string>(openApiMethods);

/**
 * Reads OpenAPI operations in path order without normalizing away vendor extensions. Collection
 * exporters use this helper so path traversal, method casing, and unsupported operation handling stay
 * consistent across Postman and Insomnia output. Optional selections are normalized to lower-case
 * methods and exact OpenAPI paths so selected endpoint exports remain deterministic.
 */
export function readOpenApiOperations(
	document: OpenApiJsonObject,
	selectedOperations: readonly ExportSelectedOperationState[] = [],
): readonly OpenApiOperationEntry[] {
	const paths = readObject(document.paths);
	const operations: OpenApiOperationEntry[] = [];
	const selection = buildSelectionSet(selectedOperations);

	for (const [path, pathItem] of Object.entries(paths)) {
		const pathObject = readObject(pathItem);

		for (const [method, operation] of Object.entries(pathObject)) {
			const normalizedMethod = method.toLowerCase();
			if (!httpMethods.has(normalizedMethod)) continue;
			if (
				selection !== null &&
				!selection.has(operationSelectionKey(path, normalizedMethod))
			) {
				continue;
			}
			operations.push({
				method: method.toUpperCase(),
				path,
				pathItem: pathObject,
				operation: readObject(operation),
			});
		}
	}

	return operations;
}

export function countOpenApiOperations(
	document: OpenApiJsonObject,
	selectedOperations: readonly ExportSelectedOperationState[] = [],
): number {
	return readOpenApiOperations(document, selectedOperations).length;
}

function buildSelectionSet(
	selectedOperations: readonly ExportSelectedOperationState[],
): ReadonlySet<string> | null {
	if (selectedOperations.length === 0) return null;
	return new Set(
		selectedOperations.map((operation) =>
			operationSelectionKey(operation.path, operation.method.toLowerCase()),
		),
	);
}

export function operationSelectionKey(path: string, method: string): string {
	return `${method.toLowerCase()} ${path}`;
}

function isOpenApiJsonObject(value: OpenApiJsonValue | undefined): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readObject(value: OpenApiJsonValue | undefined): OpenApiJsonObject {
	if (!isOpenApiJsonObject(value)) return {};
	return value;
}

export function readArray(value: OpenApiJsonValue | undefined): readonly OpenApiJsonValue[] {
	return Array.isArray(value) ? value : [];
}

export function readString(value: OpenApiJsonValue | undefined): string | undefined {
	return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

export function readJsonValue(value: OpenApiJsonValue | undefined): OpenApiJsonValue | undefined {
	return value;
}

export function stableStringify(value: OpenApiJsonValue | OpenApiJsonObject): string {
	return JSON.stringify(value, null, '\t');
}
