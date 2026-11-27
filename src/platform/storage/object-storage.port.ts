import type { StorageObjectKey } from './types/storage-object-key.type';
import type { StorageObjectMetadata } from './types/storage-object-metadata.interface';
import type { WriteStorageObjectInput } from './types/write-storage-object.input';

export const OBJECT_STORAGE = Symbol('OBJECT_STORAGE');

/**
 * Application-facing object storage port. Feature modules use logical object keys only; concrete
 * storage adapters own path normalization, directory creation, and future remote storage behavior.
 */
export interface ObjectStorage {
	putObject(input: WriteStorageObjectInput): Promise<StorageObjectMetadata>;
	getObject(key: StorageObjectKey): Promise<Buffer>;
	getTextObject(key: StorageObjectKey): Promise<string>;
	statObject(key: StorageObjectKey): Promise<StorageObjectMetadata | null>;
	deleteObject(key: StorageObjectKey): Promise<void>;
	listObjects(prefix?: StorageObjectKey): Promise<readonly StorageObjectMetadata[]>;
}
