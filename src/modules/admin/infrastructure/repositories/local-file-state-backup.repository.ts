import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { Injectable } from '@nestjs/common';

import { EnvService } from '@/platform/config/env.service';
import type {
	LocalStateBackupDetail,
	LocalStateBackupRepository,
	LocalStateBackupSummary,
} from '@/modules/admin/application/types/local-state-backup.interface';
import type { LocalStateSnapshot } from '@/modules/admin/application/types/local-state-snapshot.interface';

type BackupRecord = Readonly<Record<string, unknown>>;

interface StoredBackupFile {
	readonly version: 1;
	readonly id: string;
	readonly createdAt: string;
	readonly checksumSha256: string;
	readonly snapshot: LocalStateSnapshot;
}

/** Durable local-state backup files stored outside the mutable JSON collection directory. */
@Injectable()
export class LocalFileStateBackupRepository implements LocalStateBackupRepository {
	private readonly rootDir: string;

	constructor(env: EnvService) {
		this.rootDir = resolve(process.cwd(), env.backupsDir);
	}

	async createBackup(snapshot: LocalStateSnapshot): Promise<LocalStateBackupSummary> {
		await mkdir(this.rootDir, { recursive: true });
		const createdAt = new Date().toISOString();
		const snapshotContent = serializeSnapshot(snapshot);
		const checksumSha256 = sha256(snapshotContent);
		const id = buildBackupId(createdAt, checksumSha256);
		const stored: StoredBackupFile = {
			version: 1,
			id,
			createdAt,
			checksumSha256,
			snapshot,
		};
		const path = this.backupPath(id);
		await writeFile(path, `${JSON.stringify(stored, null, 2)}\n`, { flag: 'wx' });
		return this.toSummary(stored, (await stat(path)).size, true);
	}

	async listBackups(): Promise<readonly LocalStateBackupSummary[]> {
		await mkdir(this.rootDir, { recursive: true });
		const entries = await readdir(this.rootDir, { withFileTypes: true });
		const summaries = await Promise.all(
			entries
				.filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
				.map(async (entry) => this.readBackupFile(entry.name)),
		);

		return summaries
			.flatMap((backup) => (backup === null ? [] : [backup.summary]))
			.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
	}

	async readBackup(backupId: string): Promise<LocalStateBackupDetail | null> {
		const fileName = toBackupFileName(backupId);
		if (fileName === null) return null;
		return this.readBackupFile(fileName);
	}

	async deleteBackup(backupId: string): Promise<boolean> {
		const fileName = toBackupFileName(backupId);
		if (fileName === null) return false;
		try {
			await rm(resolve(this.rootDir, fileName));
			return true;
		} catch (error) {
			if (isNodeErrorWithCode(error, 'ENOENT')) return false;
			throw error;
		}
	}

	private async readBackupFile(fileName: string): Promise<LocalStateBackupDetail | null> {
		const id = fileName.slice(0, -'.json'.length);
		if (toBackupFileName(id) !== fileName) return null;

		try {
			const path = resolve(this.rootDir, fileName);
			const [content, metadata] = await Promise.all([readFile(path, 'utf8'), stat(path)]);
			const stored = parseStoredBackupFile(JSON.parse(content) as unknown, id);
			if (stored === null) return null;

			const checksumVerified =
				sha256(serializeSnapshot(stored.snapshot)) === stored.checksumSha256;
			return {
				summary: this.toSummary(stored, metadata.size, checksumVerified),
				snapshot: stored.snapshot,
			};
		} catch (error) {
			if (isNodeErrorWithCode(error, 'ENOENT')) return null;
			throw error;
		}
	}

	private toSummary(
		stored: StoredBackupFile,
		sizeBytes: number,
		checksumVerified: boolean,
	): LocalStateBackupSummary {
		return {
			id: stored.id,
			fileName: `${stored.id}.json`,
			createdAt: stored.createdAt,
			snapshotExportedAt: stored.snapshot.exportedAt,
			version: stored.snapshot.version,
			collectionCount: stored.snapshot.collections.length,
			recordCount: stored.snapshot.collections.reduce(
				(total, collection) => total + collection.records.length,
				0,
			),
			sizeBytes,
			checksumSha256: stored.checksumSha256,
			checksumVerified,
		};
	}

	private backupPath(id: string): string {
		return resolve(this.rootDir, `${id}.json`);
	}
}

function parseStoredBackupFile(value: unknown, expectedId: string): StoredBackupFile | null {
	if (!isRecord(value) || value.version !== 1 || value.id !== expectedId) return null;
	if (typeof value.createdAt !== 'string' || typeof value.checksumSha256 !== 'string')
		return null;
	if (!isLocalStateSnapshot(value.snapshot)) return null;

	return {
		version: 1,
		id: expectedId,
		createdAt: value.createdAt,
		checksumSha256: value.checksumSha256,
		snapshot: value.snapshot,
	};
}

function isLocalStateSnapshot(value: unknown): value is LocalStateSnapshot {
	if (!isRecord(value) || value.version !== 1 || typeof value.exportedAt !== 'string')
		return false;
	if (!Array.isArray(value.collections)) return false;

	return value.collections.every(
		(collection): collection is LocalStateSnapshot['collections'][number] =>
			isRecord(collection) &&
			typeof collection.name === 'string' &&
			Array.isArray(collection.records) &&
			collection.records.every(isRecord),
	);
}

function serializeSnapshot(snapshot: LocalStateSnapshot): string {
	return JSON.stringify(snapshot);
}

function sha256(content: string): string {
	return createHash('sha256').update(content).digest('hex');
}

function buildBackupId(createdAt: string, checksumSha256: string): string {
	const timestamp = createdAt.replace(/[^0-9]/gu, '').slice(0, 14);
	return `backup-${timestamp}-${checksumSha256.slice(0, 12)}`;
}

function toBackupFileName(backupId: string): string | null {
	if (!/^backup-[0-9]{14}-[a-f0-9]{12}$/u.test(backupId)) return null;
	return `${backupId}.json`;
}

function isRecord(value: unknown): value is BackupRecord {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNodeErrorWithCode(error: unknown, code: string): error is NodeJS.ErrnoException {
	return error instanceof Error && 'code' in error && error.code === code;
}
