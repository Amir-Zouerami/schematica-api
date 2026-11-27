import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';

import type {
	OpenApiComponentSectionMetric,
	OpenApiComponentSectionName,
	OpenApiDocumentMetrics,
} from './types/openapi-document-metrics.interface';
import type { OpenApiJsonObject, OpenApiJsonValue } from './types/openapi-json.type';

const httpMethods = new Set<string>(openApiMethods);

export const openApiComponentSectionNames: readonly OpenApiComponentSectionName[] = [
	'schemas',
	'responses',
	'parameters',
	'examples',
	'requestBodies',
	'headers',
	'securitySchemes',
	'links',
	'callbacks',
	'pathItems',
];

/** Builds cheap, deterministic counts for dashboard/workspace hydration endpoints. */
export function collectOpenApiDocumentMetrics(document: OpenApiJsonObject): OpenApiDocumentMetrics {
	const paths = readObject(document.paths);
	const components = readObject(document.components);
	const componentGroups = openApiComponentSectionNames
		.map(
			(kind): OpenApiComponentSectionMetric => ({
				kind,
				count: Object.keys(readObject(components[kind])).length,
			}),
		)
		.filter((group) => group.count > 0);

	return {
		pathCount: Object.keys(paths).length,
		operationCount: countOperations(paths),
		schemaCount: Object.keys(readObject(components.schemas)).length,
		componentCount: componentGroups.reduce((total, group) => total + group.count, 0),
		componentGroups,
		webhookCount: Object.keys(readObject(document.webhooks)).length,
		serverCount: Array.isArray(document.servers) ? document.servers.length : 0,
		tagCount: Array.isArray(document.tags) ? document.tags.length : 0,
		securitySchemeCount: Object.keys(readObject(components.securitySchemes)).length,
		rawDocument: document,
	};
}

function countOperations(paths: OpenApiJsonObject): number {
	let count = 0;
	for (const pathItem of Object.values(paths)) {
		const pathObject = readObject(pathItem);
		for (const method of Object.keys(pathObject)) {
			if (httpMethods.has(method.toLowerCase())) count += 1;
		}
	}
	return count;
}

function readObject(value: OpenApiJsonValue | undefined): OpenApiJsonObject {
	if (!isOpenApiJsonObject(value)) return {};
	return value;
}

function isOpenApiJsonObject(value: OpenApiJsonValue | undefined): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
