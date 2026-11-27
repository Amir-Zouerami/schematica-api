import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';
import type { ExportOptionsState } from '@/modules/exports/domain/types/export-options-state.interface';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';

import { countOpenApiOperations, operationSelectionKey } from './openapi-operation-reader';

const httpMethods = new Set<string>(openApiMethods);
const pathItemSharedFieldNames = new Set(['summary', 'description', 'servers', 'parameters']);

/**
 * Builds the OpenAPI payload shared by JSON and YAML exporters. Response examples are preserved by
 * default because Schematica treats them as first-class documentation data, but users can suppress
 * them for cleaner public contract exports. Export options are applied as lossy projections on a
 * cloned document so the persisted API document remains untouched.
 */
export function buildOpenApiExportPayload(
	document: CurrentApiDocumentState,
	options: ExportOptionsState,
): OpenApiJsonObject {
	let payload = structuredClone(document.document.document) as OpenApiJsonObject;

	payload = filterSelectedOperations(payload, options);
	if (!options.includeResponseExamples) payload = stripResponseExamples(payload);
	if (!options.includeSchemas) payload = stripSchemas(payload);

	return payload;
}

export function buildOpenApiExportFileBaseName(title: string): string {
	const cleaned = title
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/gu, '-')
		.replace(/^-+|-+$/gu, '');

	return cleaned.length > 0 ? cleaned : 'schematica-api';
}

export function countExportedOpenApiOperations(
	document: CurrentApiDocumentState,
	options: ExportOptionsState,
): number {
	return countOpenApiOperations(document.document.document, options.selectedOperations);
}

function filterSelectedOperations(
	document: OpenApiJsonObject,
	options: ExportOptionsState,
): OpenApiJsonObject {
	if (options.selectedOperations.length === 0) return document;

	const selection = new Set(
		options.selectedOperations.map((operation) =>
			operationSelectionKey(operation.path, operation.method),
		),
	);
	const clone = structuredClone(document) as Record<string, unknown>;
	const paths = readMutableObject(clone.paths);
	const nextPaths: Record<string, unknown> = {};

	for (const [path, pathItemValue] of Object.entries(paths)) {
		const pathItem = readMutableObject(pathItemValue);
		const nextPathItem: Record<string, unknown> = {};

		for (const [key, value] of Object.entries(pathItem)) {
			const method = key.toLowerCase();
			if (pathItemSharedFieldNames.has(key)) {
				nextPathItem[key] = value;
				continue;
			}
			if (!httpMethods.has(method)) continue;
			if (selection.has(operationSelectionKey(path, method))) nextPathItem[key] = value;
		}

		const hasSelectedOperation = Object.keys(nextPathItem).some((key) =>
			httpMethods.has(key.toLowerCase()),
		);
		if (hasSelectedOperation) nextPaths[path] = nextPathItem;
	}

	clone.paths = nextPaths;

	return clone as OpenApiJsonObject;
}

function stripResponseExamples(document: OpenApiJsonObject): OpenApiJsonObject {
	const clone = structuredClone(document) as Record<string, unknown>;
	const paths = readMutableObject(clone.paths);

	for (const pathItem of Object.values(paths)) {
		const pathObject = readMutableObject(pathItem);
		for (const operation of Object.values(pathObject)) {
			const operationObject = readMutableObject(operation);
			const responses = readMutableObject(operationObject.responses);
			for (const response of Object.values(responses)) {
				const responseObject = readMutableObject(response);
				const content = readMutableObject(responseObject.content);
				for (const mediaType of Object.values(content)) {
					const mediaTypeObject = readMutableObject(mediaType);
					delete mediaTypeObject.example;
					delete mediaTypeObject.examples;
				}
			}
		}
	}

	return clone as OpenApiJsonObject;
}

function stripSchemas(document: OpenApiJsonObject): OpenApiJsonObject {
	const clone = structuredClone(document) as Record<string, unknown>;
	const components = readMutableObject(clone.components);
	delete components.schemas;
	if (Object.keys(components).length === 0) delete clone.components;
	return clone as OpenApiJsonObject;
}

function readMutableObject(value: unknown): Record<string, unknown> {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
	return value as Record<string, OpenApiJsonValue>;
}
