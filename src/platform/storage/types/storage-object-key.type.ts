export type StorageObjectKey = string & { readonly __brand: 'StorageObjectKey' };

/**
 * Validates storage keys before they reach filesystem-backed adapters. Object keys are logical
 * forward-slash paths, not host filesystem paths; this prevents traversal and absolute-path writes.
 */
export function parseStorageObjectKey(value: string): StorageObjectKey {
	const normalized = value.trim().replaceAll('\\\\', '/');

	if (normalized.length === 0) {
		throw new Error('Storage object key cannot be empty.');
	}

	if (normalized.startsWith('/') || normalized.includes('\0')) {
		throw new Error('Storage object key must be a relative logical path.');
	}

	const segments = normalized.split('/');
	if (segments.some((segment) => segment.length === 0 || segment === '.' || segment === '..')) {
		throw new Error('Storage object key contains an unsafe path segment.');
	}

	return normalized as StorageObjectKey;
}
