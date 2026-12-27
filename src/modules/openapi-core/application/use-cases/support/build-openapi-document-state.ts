import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { SupportedOpenApiVersion } from '@/modules/openapi-core/domain/types/openapi-version.type';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';

const httpMethods = new Set<string>(openApiMethods);

/**
 * Extracts editor-facing metadata from normalized OpenAPI JSON without mutating the document. The
 * full JSON remains the source for round-tripping; this metadata is only for previews and indexing.
 */
export function buildOpenApiDocumentState(document: OpenApiJsonObject): OpenApiDocumentState {
	const info = readObject(document.info);
	const paths = readObject(document.paths);
	const openapiVersion = readOpenApiVersion(document.openapi);
	const components = readObject(document.components);
	const schemas = readObject(components.schemas);

	return {
		title: readString(info.title, 'Untitled API'),
		version: readString(info.version, '0.0.0'),
		openapiVersion,
		pathCount: Object.keys(paths).length,
		operationCount: countOperations(paths),
		schemaCount: Object.keys(schemas).length,
		document,
	};
}

function countOperations(paths: OpenApiJsonObject): number {
	let total = 0;

	for (const pathItem of Object.values(paths)) {
		const pathObject = readObject(pathItem);
		total += Object.keys(pathObject).filter((key) => httpMethods.has(key.toLowerCase())).length;
	}

	return total;
}

function readOpenApiVersion(value: unknown): SupportedOpenApiVersion {
	const version = typeof value === 'string' ? value : '';
	if (version.startsWith('3.2.')) return '3.2';
	if (version.startsWith('3.1.')) return '3.1';
	return '3.0';
}

function readObject(value: unknown): OpenApiJsonObject {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
	return value as OpenApiJsonObject;
}

function readString(value: unknown, fallback: string): string {
	return typeof value === 'string' && value.trim().length > 0 ? value : fallback;
}
