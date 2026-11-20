import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

export type ReferenceableComponentKind = 'parameters' | 'requestBodies' | 'responses';

const maxReferenceHops = 8;

/**
 * Follows a local `#/components/<kind>/<name>` reference to the object it names, so viewers can show
 * what a request body, response or parameter really contains. Anything that is not a resolvable local
 * reference, including loops and missing targets, comes back unchanged instead of failing the page.
 */
export function resolveComponentReference(
	document: OpenApiJsonObject,
	value: OpenApiJsonValue | undefined,
	kind: ReferenceableComponentKind,
): OpenApiJsonValue | undefined {
	let current = value;
	const visited = new Set<string>();

	for (let hop = 0; hop < maxReferenceHops; hop += 1) {
		if (!isObject(current)) return current;
		const reference = current.$ref;
		if (typeof reference !== 'string') return current;

		const name = readComponentName(reference, kind);
		if (name === null || visited.has(name)) return value;
		visited.add(name);

		const target = readObject(readObject(document.components)[kind])[name];
		if (target === undefined) return value;
		current = target;
	}

	return value;
}

function readComponentName(reference: string, kind: ReferenceableComponentKind): string | null {
	const prefix = `#/components/${kind}/`;
	if (!reference.startsWith(prefix)) return null;
	return decodeJsonPointerSegment(reference.slice(prefix.length));
}

function decodeJsonPointerSegment(segment: string): string {
	return decodeURIComponent(segment).replaceAll('~1', '/').replaceAll('~0', '~');
}

function isObject(value: OpenApiJsonValue | undefined): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readObject(value: OpenApiJsonValue | undefined): OpenApiJsonObject {
	return isObject(value) ? value : {};
}
