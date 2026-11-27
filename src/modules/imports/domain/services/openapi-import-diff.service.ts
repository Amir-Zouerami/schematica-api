import { Injectable } from '@nestjs/common';

import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';

import type { OpenApiImportChangeType } from '../types/openapi-import-change-type.type';
import type {
	OpenApiImportChangedComponentState,
	OpenApiImportChangedOperationState,
	OpenApiImportChangedPathState,
	OpenApiImportChangedSchemaState,
	OpenApiImportChangedWebhookState,
	OpenApiImportDiffState,
} from '../types/openapi-import-diff-state.interface';

const openApiOperationMethods = new Set<string>(openApiMethods);
const componentSectionNames = [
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
] as const;
const emptyCounts: Readonly<Record<OpenApiImportChangeType, number>> = {
	added: 0,
	changed: 0,
	removed: 0,
	unchanged: 0,
};

/**
 * Computes an OpenAPI-aware preview diff between the active document and a staged import. It avoids
 * generic JSON diff noise and focuses on the entities users actually review before applying imports.
 */
@Injectable()
export class OpenApiImportDiffService {
	diff(
		current: OpenApiDocumentState | null,
		incoming: OpenApiDocumentState,
		currentRevision: number | null,
	): OpenApiImportDiffState {
		const currentDocument = current?.document ?? null;
		const incomingDocument = incoming.document;
		const paths = comparePaths(currentDocument, incomingDocument);
		const operations = compareOperations(currentDocument, incomingDocument);
		const schemas = compareSchemas(currentDocument, incomingDocument);
		const components = compareComponents(currentDocument, incomingDocument);
		const webhooks = compareWebhooks(currentDocument, incomingDocument);

		return {
			summary: {
				hasCurrentDocument: current !== null,
				currentRevision,
				metadataChanged:
					currentDocument === null
						? true
						: metadataChanged(currentDocument, incomingDocument),
				pathChanges: countChanges(paths),
				operationChanges: countChanges(operations),
				schemaChanges: countChanges(schemas),
				componentChanges: countChanges(components),
				webhookChanges: countChanges(webhooks),
			},
			paths,
			operations,
			schemas,
			components,
			webhooks,
		};
	}
}

function comparePaths(
	currentDocument: OpenApiJsonObject | null,
	incomingDocument: OpenApiJsonObject,
): readonly OpenApiImportChangedPathState[] {
	const currentPaths = objectKeys(readObject(currentDocument, 'paths'));
	const incomingPaths = objectKeys(readObject(incomingDocument, 'paths'));
	const allPaths = sortUnique([...currentPaths, ...incomingPaths]);

	return allPaths.map((path) => ({
		path,
		changeType: compareKey(
			readObject(currentDocument, 'paths'),
			readObject(incomingDocument, 'paths'),
			path,
		),
	}));
}

function compareOperations(
	currentDocument: OpenApiJsonObject | null,
	incomingDocument: OpenApiJsonObject,
): readonly OpenApiImportChangedOperationState[] {
	const currentOperations = readOperations(currentDocument);
	const incomingOperations = readOperations(incomingDocument);
	const allKeys = sortUnique([...currentOperations.keys(), ...incomingOperations.keys()]);

	return allKeys.map((key) => {
		const [method = '', path = ''] = key.split(' ', 2);
		return {
			path,
			method,
			changeType: compareSerialized(currentOperations.get(key), incomingOperations.get(key)),
		};
	});
}

function compareSchemas(
	currentDocument: OpenApiJsonObject | null,
	incomingDocument: OpenApiJsonObject,
): readonly OpenApiImportChangedSchemaState[] {
	const currentSchemas = readComponents(currentDocument, 'schemas');
	const incomingSchemas = readComponents(incomingDocument, 'schemas');
	const allSchemaNames = sortUnique([...currentSchemas.keys(), ...incomingSchemas.keys()]);

	return allSchemaNames.map((name) => ({
		name,
		changeType: compareSerialized(currentSchemas.get(name), incomingSchemas.get(name)),
	}));
}

function compareComponents(
	currentDocument: OpenApiJsonObject | null,
	incomingDocument: OpenApiJsonObject,
): readonly OpenApiImportChangedComponentState[] {
	return componentSectionNames.flatMap((kind) => {
		const currentComponents = readComponents(currentDocument, kind);
		const incomingComponents = readComponents(incomingDocument, kind);
		const allNames = sortUnique([...currentComponents.keys(), ...incomingComponents.keys()]);

		return allNames.map((name) => ({
			kind,
			name,
			changeType: compareSerialized(
				currentComponents.get(name),
				incomingComponents.get(name),
			),
		}));
	});
}

function compareWebhooks(
	currentDocument: OpenApiJsonObject | null,
	incomingDocument: OpenApiJsonObject,
): readonly OpenApiImportChangedWebhookState[] {
	const currentWebhooks = readObject(currentDocument, 'webhooks');
	const incomingWebhooks = readObject(incomingDocument, 'webhooks');
	const names = sortUnique([...objectKeys(currentWebhooks), ...objectKeys(incomingWebhooks)]);

	return names.map((name) => ({
		name,
		changeType: compareSerialized(currentWebhooks?.[name], incomingWebhooks?.[name]),
	}));
}

function compareKey(
	currentParent: OpenApiJsonObject | null,
	incomingParent: OpenApiJsonObject | null,
	key: string,
): OpenApiImportChangeType {
	return compareSerialized(currentParent?.[key], incomingParent?.[key]);
}

function compareSerialized(
	currentValue: OpenApiJsonValue | undefined,
	incomingValue: OpenApiJsonValue | undefined,
): OpenApiImportChangeType {
	if (currentValue === undefined && incomingValue !== undefined) return 'added';
	if (currentValue !== undefined && incomingValue === undefined) return 'removed';
	if (stableStringify(currentValue) === stableStringify(incomingValue)) return 'unchanged';
	return 'changed';
}

function metadataChanged(
	currentDocument: OpenApiJsonObject,
	incomingDocument: OpenApiJsonObject,
): boolean {
	return (
		stableStringify(currentDocument.openapi) !== stableStringify(incomingDocument.openapi) ||
		stableStringify(currentDocument.info) !== stableStringify(incomingDocument.info) ||
		stableStringify(currentDocument.servers) !== stableStringify(incomingDocument.servers) ||
		stableStringify(currentDocument.tags) !== stableStringify(incomingDocument.tags) ||
		stableStringify(currentDocument.security) !== stableStringify(incomingDocument.security) ||
		stableStringify(currentDocument.externalDocs) !==
			stableStringify(incomingDocument.externalDocs)
	);
}

function readOperations(document: OpenApiJsonObject | null): Map<string, OpenApiJsonValue> {
	const operations = new Map<string, OpenApiJsonValue>();
	const paths = readObject(document, 'paths');
	if (paths === null) return operations;

	for (const path of objectKeys(paths)) {
		const pathItem = asObject(paths[path]);
		if (pathItem === null) continue;
		for (const method of objectKeys(pathItem)) {
			const normalizedMethod = method.toLowerCase();
			if (!openApiOperationMethods.has(normalizedMethod)) continue;
			const operation = pathItem[method];
			if (operation === undefined) continue;
			operations.set(`${normalizedMethod} ${path}`, operation);
		}
	}

	return operations;
}

function readComponents(
	document: OpenApiJsonObject | null,
	sectionName: (typeof componentSectionNames)[number],
): Map<string, OpenApiJsonValue> {
	const components = new Map<string, OpenApiJsonValue>();
	const componentsObject = readObject(document, 'components');
	const section = readObject(componentsObject, sectionName);
	if (section === null) return components;

	for (const componentName of objectKeys(section)) {
		const component = section[componentName];
		if (component === undefined) continue;
		components.set(componentName, component);
	}
	return components;
}

function readObject(document: OpenApiJsonObject | null, key: string): OpenApiJsonObject | null {
	if (document === null) return null;
	return asObject(document[key]);
}

function asObject(value: OpenApiJsonValue | undefined): OpenApiJsonObject | null {
	if (value === null || value === undefined || Array.isArray(value) || typeof value !== 'object')
		return null;
	return value as OpenApiJsonObject;
}

function objectKeys(value: OpenApiJsonObject | null): readonly string[] {
	return value === null ? [] : Object.keys(value);
}

function sortUnique(values: Iterable<string>): readonly string[] {
	return [...new Set(values)].sort((left, right) => left.localeCompare(right));
}

function countChanges<T extends { readonly changeType: OpenApiImportChangeType }>(
	items: readonly T[],
): Readonly<Record<OpenApiImportChangeType, number>> {
	return items.reduce<Readonly<Record<OpenApiImportChangeType, number>>>(
		(counts, item) => ({ ...counts, [item.changeType]: counts[item.changeType] + 1 }),
		emptyCounts,
	);
}

function stableStringify(value: OpenApiJsonValue | undefined): string {
	return JSON.stringify(sortForComparison(value));
}

function sortForComparison(value: OpenApiJsonValue | undefined): OpenApiJsonValue | undefined {
	if (value === undefined || value === null || typeof value !== 'object') return value;
	if (Array.isArray(value)) return value.map((item) => sortForComparison(item) ?? null);

	return Object.fromEntries(
		Object.entries(value)
			.sort(([left], [right]) => left.localeCompare(right))
			.map(([key, entryValue]) => [key, sortForComparison(entryValue) ?? null]),
	) as OpenApiJsonObject;
}
