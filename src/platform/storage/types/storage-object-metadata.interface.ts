import type { StorageObjectKey } from './storage-object-key.type';

export interface StorageObjectMetadata {
	readonly key: StorageObjectKey;
	readonly sizeBytes: number;
	readonly contentType: string;
	readonly etag: string;
	readonly updatedAt: string;
}
