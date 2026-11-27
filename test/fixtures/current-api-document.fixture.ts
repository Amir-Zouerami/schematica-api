import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';
import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { createOpenApiDocumentFixture } from './openapi-document.fixture';

/**
 * Builds the persisted API-document state expected by exporter plugins. Export tests should focus on
 * export semantics, not repeat the parse/normalize pipeline that is covered by OpenAPI core tests.
 */
export function createCurrentApiDocumentFixture(
	overrides: {
		readonly title?: string;
		readonly document?: OpenApiJsonObject;
		readonly revision?: number;
	} = {},
): CurrentApiDocumentState {
	const document = overrides.document ?? createOpenApiDocumentFixture();
	const title = overrides.title ?? readInfoTitle(document);
	const version = readInfoVersion(document);
	const openApiDocument: OpenApiDocumentState = {
		title,
		version,
		openapiVersion: '3.1',
		pathCount: Object.keys(readObject(document.paths)).length,
		operationCount: countOperations(document),
		schemaCount: Object.keys(readObject(readObject(document.components).schemas)).length,
		document,
	};

	return {
		projectId: 'project-fixture' as EntityId,
		sourceImportJobId: 'import-job-fixture' as EntityId,
		document: openApiDocument,
		revision: overrides.revision ?? 1,
		importedAt: new Date('2026-01-01T00:00:00.000Z'),
		updatedAt: new Date('2026-01-01T00:00:00.000Z'),
	};
}

function readInfoTitle(document: OpenApiJsonObject): string {
	const info = readObject(document.info);
	return typeof info.title === 'string' ? info.title : 'Fixture API';
}

function readInfoVersion(document: OpenApiJsonObject): string {
	const info = readObject(document.info);
	return typeof info.version === 'string' ? info.version : '1.0.0';
}

function countOperations(document: OpenApiJsonObject): number {
	const paths = readObject(document.paths);
	let count = 0;

	for (const pathItem of Object.values(paths)) {
		const pathObject = readObject(pathItem);
		for (const method of Object.keys(pathObject)) {
			if (
				['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'].includes(
					method,
				)
			) {
				count += 1;
			}
		}
	}

	return count;
}

function readObject(value: unknown): OpenApiJsonObject {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
	return value as OpenApiJsonObject;
}
