import type { ExportSelectedOperationState } from '@/modules/exports/domain/types/export-selected-operation-state.interface';
import type { ExportWarning } from '@/modules/exports/domain/types/export-warning.interface';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';

const openApiHttpMethods = new Set<string>(openApiMethods);

/**
 * Reports selected operations that do not exist in the source document. Selected-operation exports are
 * allowed to proceed because a frontend selection can race with document edits, but the artifact must
 * tell the caller which requested rows were ignored instead of silently producing an incomplete file.
 */
export function buildSelectedOperationWarnings(input: {
	readonly document: OpenApiJsonObject;
	readonly selectedOperations: readonly ExportSelectedOperationState[];
}): readonly ExportWarning[] {
	if (input.selectedOperations.length === 0) return [];

	const availableOperations = readAvailableOperationKeys(input.document);
	return input.selectedOperations
		.filter(
			(operation) => !availableOperations.has(operationKey(operation.path, operation.method)),
		)
		.map((operation) => ({
			code: 'EXPORT_SELECTED_OPERATION_NOT_FOUND',
			message: `Selected operation ${operation.method.toUpperCase()} ${operation.path} was not found in the source OpenAPI document.`,
			path: `selectedOperations.${operation.method.toLowerCase()} ${operation.path}`,
		}));
}

function readAvailableOperationKeys(document: OpenApiJsonObject): ReadonlySet<string> {
	const paths = readObject(document.paths);
	const keys = new Set<string>();

	for (const [path, pathItemValue] of Object.entries(paths)) {
		const pathItem = readObject(pathItemValue);
		for (const method of Object.keys(pathItem)) {
			const normalizedMethod = method.toLowerCase();
			if (openApiHttpMethods.has(normalizedMethod))
				keys.add(operationKey(path, normalizedMethod));
		}
	}

	return keys;
}

function operationKey(path: string, method: string): string {
	return `${method.toLowerCase()} ${path}`;
}

function readObject(value: OpenApiJsonValue | undefined): OpenApiJsonObject {
	return isOpenApiJsonObject(value) ? value : {};
}

function isOpenApiJsonObject(value: OpenApiJsonValue | undefined): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
