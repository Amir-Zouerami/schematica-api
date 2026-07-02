export type JsonStoreCollectionKey = string & { readonly __brand: 'JsonStoreCollectionKey' };

/**
 * Restricts local persistence collections to stable logical names. This prevents feature modules
 * from turning a collection name into an arbitrary filesystem path.
 */
export function parseJsonStoreCollectionKey(value: string): JsonStoreCollectionKey {
	const normalized = value.trim();

	if (!/^[a-z][a-z0-9-]*$/.test(normalized)) {
		throw new Error('JSON store collection key must use kebab-case ASCII identifiers.');
	}

	return normalized as JsonStoreCollectionKey;
}
