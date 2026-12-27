import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** A document ready for the rule engine, and how to spell its findings the way the document does. */
export interface LintableDocument {
	readonly document: OpenApiJsonObject;
	/** Puts a finding's path back in terms of the real document. */
	readonly respell: (path: string) => string;
}

/**
 * The rule engine knows OpenAPI up to 3.1. A 3.2 document is checked as the 3.1 document it is
 * otherwise: a copy with what 3.2 added taken out, so a tag's `kind` is not reported as an unknown
 * member. A `query` operation is checked in the place of a method it does not use on the same path,
 * and its findings are spelled back. The document itself is never changed.
 */
export function forLinting(document: OpenApiJsonObject): LintableDocument {
	const version = document.openapi;
	if (typeof version !== 'string' || !version.startsWith('3.2.')) {
		return { document, respell: (path) => path };
	}

	// A copy that may be changed: the document itself is read-only.
	const copy = JSON.parse(JSON.stringify(document)) as Record<string, Json>;
	copy.openapi = '3.1.0';
	delete copy.$self;
	stripTags(copy.tags);
	const renamed = [
		...standInForQuery('paths', copy.paths),
		...standInForQuery('webhooks', copy.webhooks),
	];
	stripPathItems(copy.paths);
	stripPathItems(copy.webhooks);
	const components = asObject(copy.components);
	if (components !== null) {
		stripPathItems(components.pathItems);
		for (const scheme of Object.values(asObject(components.securitySchemes) ?? {})) {
			const entry = asObject(scheme);
			if (entry !== null) {
				delete entry.oauth2MetadataUrl;
				delete entry.deprecated;
			}
		}
	}
	for (const server of Array.isArray(copy.servers) ? copy.servers : []) {
		const entry = asObject(server);
		if (entry !== null) delete entry.name;
	}
	stripMembers(copy, null);

	return {
		document: copy as OpenApiJsonObject,
		respell: (path) => {
			for (const { from, to } of renamed) {
				if (path === from || path.startsWith(`${from}.`) || path.startsWith(`${from}[`)) {
					return `${to}${path.slice(from.length)}`;
				}
			}
			return path;
		},
	};
}

const standInMethods = ['post', 'put', 'patch'] as const;

/**
 * Moves each `query` operation to a method its path item does not have, so the rules check it, and
 * says where each one went in the paths findings use.
 */
function standInForQuery(
	section: string,
	items: Json,
): readonly { readonly from: string; readonly to: string }[] {
	const moves: { from: string; to: string }[] = [];
	for (const [name, item] of Object.entries(asObject(items) ?? {})) {
		const entry = asObject(item);
		if (entry === null || entry.query === undefined) continue;
		const method = standInMethods.find((candidate) => entry[candidate] === undefined);
		if (method === undefined) continue;
		entry[method] = entry.query;
		const base = `$.${section}.${JSON.stringify(name)}`;
		moves.push({ from: `${base}.${method}`, to: `${base}.query` });
	}
	return moves;
}

type Json = unknown;

function asObject(value: Json): Record<string, Json> | null {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
		? (value as Record<string, Json>)
		: null;
}

function stripTags(tags: Json): void {
	for (const tag of Array.isArray(tags) ? tags : []) {
		const entry = asObject(tag);
		if (entry !== null) {
			delete entry.parent;
			delete entry.kind;
		}
	}
}

function stripPathItems(items: Json): void {
	for (const item of Object.values(asObject(items) ?? {})) {
		const entry = asObject(item);
		if (entry !== null) {
			delete entry.query;
			delete entry.additionalOperations;
		}
	}
}

/** Members of media types and examples that 3.2 added, wherever they are. */
const addedMediaTypeMembers = ['itemSchema', 'itemEncoding', 'prefixEncoding'] as const;
const addedExampleMembers = ['dataValue', 'serializedValue'] as const;

function stripMembers(node: Json, parentKey: string | null): void {
	if (Array.isArray(node)) {
		for (const item of node) stripMembers(item, parentKey);
		return;
	}
	const entry = asObject(node);
	if (entry === null) return;

	// A schema's `properties` and an `examples` map hold names chosen by people, not members.
	if (parentKey !== 'properties' && parentKey !== 'examples') {
		for (const name of addedMediaTypeMembers) delete entry[name];
	}
	if (parentKey === 'examples') {
		for (const example of Object.values(entry)) {
			const value = asObject(example);
			if (value !== null) for (const name of addedExampleMembers) delete value[name];
		}
	}
	for (const [key, child] of Object.entries(entry)) stripMembers(child, key);
}
