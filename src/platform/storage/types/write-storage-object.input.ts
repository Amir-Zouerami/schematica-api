import type { StorageObjectKey } from './storage-object-key.type';

export interface WriteStorageObjectInput {
	readonly key: StorageObjectKey;
	readonly content: Buffer | string;
	readonly contentType: string;
}
