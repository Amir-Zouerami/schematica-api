import { Injectable } from '@nestjs/common';

import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';

import type { ImportApplyMode } from '../types/import-apply-mode.type';
import type { ImportApplySelection } from '../types/import-apply-selection.interface';
import type { ImportComponentSectionName } from '../types/import-component-section-name.type';

interface MergeInput {
	readonly current: OpenApiDocumentState | null;
	readonly incoming: OpenApiDocumentState;
	readonly mode: ImportApplyMode;
	readonly deleteMissing: boolean;
	readonly selection?: ImportApplySelection;
}

type MutableOpenApiJsonObject = { [key: string]: OpenApiJsonValue };

const componentSectionNames: readonly ImportComponentSectionName[] = [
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
const componentSectionNameSet = new Set<string>(componentSectionNames);
const openApiOperationMethods = new Set<string>(openApiMethods);
const pathItemSharedFieldNames = new Set(['summary', 'description', 'servers', 'parameters']);
const metadataFieldNames = [
	'openapi',
	'info',
	'externalDocs',
	'servers',
	'tags',
	'security',
] as const;

/**
 * Builds the OpenAPI JSON that should become current when a staged import is applied. Merge mode is
 * deliberately conservative: imported entities overwrite matching current entities, while unrelated
 * paths/components/webhooks remain unless the caller explicitly asks to delete missing imported keys.
 * Selection support powers the review UI by filtering the staged document before merge without
 * reparsing raw input.
 */
@Injectable()
export class OpenApiImportMergeService {
	buildNextDocument(input: MergeInput): OpenApiJsonObject {
		const incoming =
			input.selection === undefined
				? input.incoming.document
				: buildSelectedIncomingDocument(input.incoming.document, input.selection);

		if (input.current === null || input.mode === 'replace') {
			return cloneObject(incoming);
		}

		const base = cloneObject(input.current.document);

		copyMetadata(base, incoming, true);
		mergePaths(base, incoming, input.deleteMissing);
		mergeComponents(base, incoming, input.deleteMissing);
		mergeWebhooks(base, incoming, input.deleteMissing);
		mergeVendorExtensions(base, incoming);
		base.openapi = mergedVersion(
			input.current.document.openapi,
			input.incoming.document.openapi,
			input.selection === undefined || input.selection.includeMetadata === true,
			base,
		);

		return base;
	}
}

/**
 * The version a merged document is written as: the newer of the two it came from, so merging an
 * older file never takes a 3.2 document back to 3.1, and never less than 3.2 once it holds a QUERY
 * operation, which only 3.2 has. A selected import that leaves the metadata behind keeps the
 * document's own version unless it brought a QUERY operation.
 */
function mergedVersion(
	current: OpenApiJsonValue | undefined,
	incoming: OpenApiJsonValue | undefined,
	incomingCounts: boolean,
	merged: OpenApiJsonObject,
): string {
	const own = typeof current === 'string' ? current : '3.1.0';
	const candidates = [own, ...(incomingCounts && typeof incoming === 'string' ? [incoming] : [])];
	let version = candidates.reduce((newest, next) =>
		compareVersions(next, newest) > 0 ? next : newest,
	);
	if (hasQueryOperation(merged) && compareVersions(version, '3.2.0') < 0) version = '3.2.0';
	return version;
}

function compareVersions(left: string, right: string): number {
	const parts = (version: string) =>
		version.split('.').map((part) => Number.parseInt(part, 10) || 0);
	const [a, b] = [parts(left), parts(right)];
	for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
		const difference = (a[index] ?? 0) - (b[index] ?? 0);
		if (difference !== 0) return difference;
	}
	return 0;
}

function hasQueryOperation(document: OpenApiJsonObject): boolean {
	return ['paths', 'webhooks'].some((section) =>
		Object.values(asObject(document[section]) ?? {}).some(
			(item) => asObject(item)?.query !== undefined,
		),
	);
}

function buildSelectedIncomingDocument(
	incoming: OpenApiJsonObject,
	selection: ImportApplySelection,
): OpenApiJsonObject {
	const selected: MutableOpenApiJsonObject = {};

	copyMetadata(selected, incoming, selection.includeMetadata === true);
	copySelectedPaths(selected, incoming, selection);
	copySelectedComponents(selected, incoming, selection);
	copySelectedWebhooks(selected, incoming, selection);
	mergeVendorExtensions(selected, incoming);

	return selected;
}

function copyMetadata(
	base: MutableOpenApiJsonObject,
	incoming: OpenApiJsonObject,
	includeMetadata: boolean,
): void {
	if (!includeMetadata) return;

	for (const key of metadataFieldNames) {
		copyRootField(base, incoming, key);
	}
}

function copySelectedPaths(
	selected: MutableOpenApiJsonObject,
	incoming: OpenApiJsonObject,
	selection: ImportApplySelection,
): void {
	const incomingPaths = asObject(incoming.paths);
	if (incomingPaths === null) return;

	const selectedWholePaths = new Set(selection.paths ?? []);
	const selectedOperations = new Map<string, Set<string>>();

	for (const operation of selection.operations ?? []) {
		const methods = selectedOperations.get(operation.path) ?? new Set<string>();
		methods.add(operation.method.toLowerCase());
		selectedOperations.set(operation.path, methods);
	}

	if (selectedWholePaths.size === 0 && selectedOperations.size === 0) return;

	const selectedPaths = ensureObject(selected, 'paths');

	for (const [path, incomingPathItemValue] of Object.entries(incomingPaths)) {
		const incomingPathItem = asObject(incomingPathItemValue);
		if (incomingPathItem === null) continue;

		if (selectedWholePaths.has(path)) {
			selectedPaths[path] = cloneObject(incomingPathItem);
			continue;
		}

		const methods = selectedOperations.get(path);
		if (methods === undefined || methods.size === 0) continue;

		const selectedPathItem: MutableOpenApiJsonObject = {};
		for (const [key, value] of Object.entries(incomingPathItem)) {
			if (pathItemSharedFieldNames.has(key) || methods.has(key.toLowerCase())) {
				selectedPathItem[key] = cloneValue(value);
			}
		}

		if (Object.keys(selectedPathItem).some((key) => openApiOperationMethods.has(key))) {
			selectedPaths[path] = selectedPathItem;
		}
	}
}

function copySelectedComponents(
	selected: MutableOpenApiJsonObject,
	incoming: OpenApiJsonObject,
	selection: ImportApplySelection,
): void {
	const incomingComponents = asObject(incoming.components);
	if (incomingComponents === null) return;

	const selectedComponents = readSelectedComponentMap(selection);
	const hasExplicitComponentSelection =
		selection.schemas !== undefined || selection.components !== undefined;
	if (selectedComponents.size === 0) {
		const hasPathSelection =
			(selection.paths?.length ?? 0) > 0 || (selection.operations?.length ?? 0) > 0;
		if (!hasPathSelection || hasExplicitComponentSelection) return;
		selected.components = cloneObject(incomingComponents);
		return;
	}

	const outputComponents = ensureObject(selected, 'components');
	for (const [sectionName, componentNames] of selectedComponents.entries()) {
		const incomingSection = asObject(incomingComponents[sectionName]);
		if (incomingSection === null) continue;

		const outputSection = ensureObject(outputComponents, sectionName);
		for (const componentName of componentNames) {
			const component = incomingSection[componentName];
			if (component !== undefined) outputSection[componentName] = cloneValue(component);
		}
	}
}

function readSelectedComponentMap(
	selection: ImportApplySelection,
): Map<ImportComponentSectionName, Set<string>> {
	const selectedComponents = new Map<ImportComponentSectionName, Set<string>>();

	for (const schemaName of selection.schemas ?? []) {
		addSelectedComponent(selectedComponents, 'schemas', schemaName);
	}

	for (const component of selection.components ?? []) {
		if (!isComponentSectionName(component.kind)) continue;
		addSelectedComponent(selectedComponents, component.kind, component.name);
	}

	return selectedComponents;
}

function addSelectedComponent(
	selectedComponents: Map<ImportComponentSectionName, Set<string>>,
	sectionName: ImportComponentSectionName,
	componentName: string,
): void {
	const componentNames = selectedComponents.get(sectionName) ?? new Set<string>();
	componentNames.add(componentName);
	selectedComponents.set(sectionName, componentNames);
}

function copySelectedWebhooks(
	selected: MutableOpenApiJsonObject,
	incoming: OpenApiJsonObject,
	selection: ImportApplySelection,
): void {
	if ((selection.webhooks?.length ?? 0) === 0) return;

	const incomingWebhooks = asObject(incoming.webhooks);
	if (incomingWebhooks === null) return;

	const selectedWebhooks = ensureObject(selected, 'webhooks');
	for (const webhookName of selection.webhooks ?? []) {
		const webhook = incomingWebhooks[webhookName];
		if (webhook !== undefined) selectedWebhooks[webhookName] = cloneValue(webhook);
	}
}

function mergePaths(
	base: MutableOpenApiJsonObject,
	incoming: OpenApiJsonObject,
	deleteMissing: boolean,
): void {
	const incomingPaths = asObject(incoming.paths);
	if (incomingPaths === null) return;

	const basePaths = ensureObject(base, 'paths');

	if (deleteMissing) {
		for (const existingPath of Object.keys(basePaths)) {
			if (incomingPaths[existingPath] === undefined) delete basePaths[existingPath];
		}
	}

	for (const [path, incomingPathItemValue] of Object.entries(incomingPaths)) {
		const incomingPathItem = asObject(incomingPathItemValue);
		const basePathItem = asObject(basePaths[path]);
		basePaths[path] =
			incomingPathItem === null || basePathItem === null
				? cloneValue(incomingPathItemValue)
				: { ...basePathItem, ...cloneObject(incomingPathItem) };
	}
}

function mergeComponents(
	base: MutableOpenApiJsonObject,
	incoming: OpenApiJsonObject,
	deleteMissing: boolean,
): void {
	const incomingComponents = asObject(incoming.components);
	if (incomingComponents === null) return;

	const baseComponents = ensureObject(base, 'components');

	for (const sectionName of componentSectionNames) {
		const incomingSection = asObject(incomingComponents[sectionName]);
		if (incomingSection === null) continue;
		const baseSection = ensureObject(baseComponents, sectionName);

		if (deleteMissing) {
			for (const existingKey of Object.keys(baseSection)) {
				if (incomingSection[existingKey] === undefined) delete baseSection[existingKey];
			}
		}

		for (const [key, value] of Object.entries(incomingSection)) {
			baseSection[key] = cloneValue(value);
		}

		if (Object.keys(baseSection).length === 0) delete baseComponents[sectionName];
	}

	for (const [key, value] of Object.entries(incomingComponents)) {
		if (isComponentSectionName(key)) continue;
		if (key.startsWith('x-')) baseComponents[key] = cloneValue(value);
	}
}

function mergeWebhooks(
	base: MutableOpenApiJsonObject,
	incoming: OpenApiJsonObject,
	deleteMissing: boolean,
): void {
	const incomingWebhooks = asObject(incoming.webhooks);
	if (incomingWebhooks === null) {
		if (deleteMissing) delete base.webhooks;
		return;
	}

	const baseWebhooks = ensureObject(base, 'webhooks');
	if (deleteMissing) {
		for (const existingWebhook of Object.keys(baseWebhooks)) {
			if (incomingWebhooks[existingWebhook] === undefined)
				delete baseWebhooks[existingWebhook];
		}
	}

	for (const [webhookName, webhook] of Object.entries(incomingWebhooks)) {
		baseWebhooks[webhookName] = cloneValue(webhook);
	}

	if (Object.keys(baseWebhooks).length === 0) delete base.webhooks;
}

function mergeVendorExtensions(base: MutableOpenApiJsonObject, incoming: OpenApiJsonObject): void {
	for (const [key, value] of Object.entries(incoming)) {
		if (key.startsWith('x-')) base[key] = cloneValue(value);
	}
}

function copyRootField(
	base: MutableOpenApiJsonObject,
	incoming: OpenApiJsonObject,
	key: string,
): void {
	if (incoming[key] !== undefined) base[key] = cloneValue(incoming[key]);
}

function ensureObject(parent: MutableOpenApiJsonObject, key: string): MutableOpenApiJsonObject {
	const existing = asObject(parent[key]);
	if (existing !== null) return existing;
	const created: MutableOpenApiJsonObject = {};
	parent[key] = created;
	return created;
}

function asObject(value: OpenApiJsonValue | undefined): MutableOpenApiJsonObject | null {
	if (value === null || value === undefined || Array.isArray(value) || typeof value !== 'object')
		return null;
	return value as MutableOpenApiJsonObject;
}

function isComponentSectionName(value: string): value is ImportComponentSectionName {
	return componentSectionNameSet.has(value);
}

function cloneObject(value: OpenApiJsonObject): MutableOpenApiJsonObject {
	return structuredClone(value);
}

function cloneValue(value: OpenApiJsonValue): OpenApiJsonValue {
	return structuredClone(value);
}
