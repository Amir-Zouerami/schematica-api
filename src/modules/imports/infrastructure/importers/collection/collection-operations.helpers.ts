import type {
	CollectionImportWarning,
	ImportedHttpOperation,
} from './types/imported-http-operation.interface';

import { isHttpMethod } from './import-json.helpers';

/**
 * Keeps the operations an OpenAPI document can describe, and says what it left out. A path holds one
 * operation per method, so of several requests to the same method and path the first is kept, and a
 * method OpenAPI has no operation for (such as QUERY) is skipped, rather than overwriting or
 * corrupting the document without a word.
 */
export function keepDescribableOperations(
	operations: readonly ImportedHttpOperation[],
	warnings: CollectionImportWarning[],
	source: { readonly prefix: string; readonly path: string },
): readonly ImportedHttpOperation[] {
	const first = new Map<string, string>();
	return operations.filter((operation) => {
		if (!isHttpMethod(operation.method)) {
			warnings.push({
				code: `${source.prefix}_METHOD_UNSUPPORTED`,
				message: `“${operation.name}” uses ${operation.method}, which OpenAPI has no operation for. It was skipped.`,
				path: source.path,
			});
			return false;
		}
		const key = `${operation.method} ${operation.path}`;
		const kept = first.get(key);
		if (kept !== undefined) {
			warnings.push({
				code: `${source.prefix}_DUPLICATE_OPERATION`,
				message: `“${operation.name}” sends ${key} like “${kept}”, and OpenAPI describes it once. Only “${kept}” was imported.`,
				path: source.path,
			});
			return false;
		}
		first.set(key, operation.name);
		return true;
	});
}
