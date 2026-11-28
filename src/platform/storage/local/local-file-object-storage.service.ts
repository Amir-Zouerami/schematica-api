import { Injectable, OnModuleInit } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';

import { EnvService } from '@/platform/config/env.service';

import type { ObjectStorage } from '../object-storage.port';
import type { StorageDiagnosticsReader } from '../storage-diagnostics.port';
import type { StorageDiagnostics } from '../types/storage-diagnostics.interface';
import type { StorageObjectMetadata } from '../types/storage-object-metadata.interface';
import type { WriteStorageObjectInput } from '../types/write-storage-object.input';

import { parseStorageObjectKey, type StorageObjectKey } from '../types/storage-object-key.type';

/**
 * Local filesystem implementation of object storage. It is intentionally isolated at the platform
 * boundary so imports, attachments, and release assets can later move to S3-compatible storage
 * without rewriting feature modules.
 */
@Injectable()
export class LocalFileObjectStorageService
	implements ObjectStorage, StorageDiagnosticsReader, OnModuleInit
{
	private readonly rootDir: string;
	private initialized = false;

	constructor(private readonly env: EnvService) {
		this.rootDir = resolve(process.cwd(), this.env.uploadsDir);
	}

	async onModuleInit(): Promise<void> {
		await mkdir(this.rootDir, { recursive: true });
		this.initialized = true;
	}

	async putObject(input: WriteStorageObjectInput): Promise<StorageObjectMetadata> {
		const absolutePath = this.resolveObjectPath(input.key);
		await mkdir(dirname(absolutePath), { recursive: true });
		// Written aside and renamed into place, so nothing ever reads a half-written object.
		const partial = `${absolutePath}.${randomUUID()}.partial`;
		await writeFile(partial, input.content);
		await rename(partial, absolutePath);
		return this.buildMetadata(input.key, input.contentType);
	}

	async getObject(key: StorageObjectKey): Promise<Buffer> {
		return readFile(this.resolveObjectPath(key));
	}

	async getTextObject(key: StorageObjectKey): Promise<string> {
		return readFile(this.resolveObjectPath(key), 'utf8');
	}

	async statObject(key: StorageObjectKey): Promise<StorageObjectMetadata | null> {
		try {
			return await this.buildMetadata(key, 'application/octet-stream');
		} catch (error) {
			if (isNodeErrorWithCode(error, 'ENOENT')) {
				return null;
			}
			throw error;
		}
	}

	async deleteObject(key: StorageObjectKey): Promise<void> {
		await rm(this.resolveObjectPath(key), { force: true });
	}

	async listObjects(prefix?: StorageObjectKey): Promise<readonly StorageObjectMetadata[]> {
		const startDir = prefix === undefined ? this.rootDir : this.resolveObjectPath(prefix);
		const entries = await this.collectFiles(startDir);
		const metadata = await Promise.all(
			entries.map((absolutePath) =>
				this.buildMetadata(this.toObjectKey(absolutePath), 'application/octet-stream'),
			),
		);
		return metadata.sort((left, right) => left.key.localeCompare(right.key));
	}

	getDiagnostics(): StorageDiagnostics {
		return {
			provider: 'local-filesystem',
			rootDir: this.rootDir,
			publicAssetsDir: this.env.publicAssetsDir,
			uploadsDir: this.env.uploadsDir,
			logsDir: this.env.logsDir,
			initialized: this.initialized,
		};
	}

	private resolveObjectPath(key: StorageObjectKey): string {
		const absolutePath = resolve(this.rootDir, key);
		const relativePath = relative(this.rootDir, absolutePath);

		if (
			relativePath.startsWith('..') ||
			relativePath === '' ||
			relativePath.includes(`..${sep}`)
		) {
			throw new Error('Resolved storage object path escapes the storage root.');
		}

		return absolutePath;
	}

	private async buildMetadata(
		key: StorageObjectKey,
		contentType: string,
	): Promise<StorageObjectMetadata> {
		const absolutePath = this.resolveObjectPath(key);
		const [fileStat, fileBuffer] = await Promise.all([
			stat(absolutePath),
			readFile(absolutePath),
		]);
		return {
			key,
			sizeBytes: fileStat.size,
			contentType,
			etag: createHash('sha256').update(fileBuffer).digest('hex'),
			updatedAt: fileStat.mtime.toISOString(),
		};
	}

	private async collectFiles(directory: string): Promise<readonly string[]> {
		try {
			const entries = await readdir(directory, { withFileTypes: true });
			const nested = await Promise.all(
				entries.map(async (entry) => {
					const absolutePath = join(directory, entry.name);
					if (entry.isDirectory()) {
						return this.collectFiles(absolutePath);
					}
					if (entry.isFile()) {
						return [absolutePath] as const;
					}
					return [] as const;
				}),
			);
			return nested.flat();
		} catch (error) {
			if (isNodeErrorWithCode(error, 'ENOENT')) {
				return [];
			}
			throw error;
		}
	}

	private toObjectKey(absolutePath: string): StorageObjectKey {
		return parseStorageObjectKey(relative(this.rootDir, absolutePath).split(sep).join('/'));
	}
}

function isNodeErrorWithCode(error: unknown, code: string): error is NodeJS.ErrnoException {
	return error instanceof Error && 'code' in error && error.code === code;
}
