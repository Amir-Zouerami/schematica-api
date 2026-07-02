import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import type {
	JsonStoreRestoreResult,
	JsonStoreSnapshotValidationResult,
} from '@/platform/persistence/types/json-store-restore.interface';
import type { JsonStoreSnapshot } from '@/platform/persistence/types/json-store-snapshot.interface';
import type { LocalStateSnapshotRepository } from '@/modules/admin/application/types/local-state-snapshot-repository.interface';
import type {
	LocalStateRestoreCommand,
	LocalStateRestoreResult,
	LocalStateSnapshotValidationResult,
} from '@/modules/admin/application/types/local-state-restore.interface';
import type { LocalStateSnapshot } from '@/modules/admin/application/types/local-state-snapshot.interface';

/**
 * Adapter between admin backup use-cases and the current JSON persistence engine. This keeps the
 * application layer stable when the same admin workflow later writes through SQLite/PostgreSQL
 * repository implementations instead of local JSON files or SQL collection rows.
 */
@Injectable()
export class JsonFileLocalStateSnapshotRepository implements LocalStateSnapshotRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async exportSnapshot(): Promise<LocalStateSnapshot> {
		return toLocalStateSnapshot(await this.store.exportSnapshot());
	}

	async validateSnapshot(snapshot: unknown): Promise<LocalStateSnapshotValidationResult> {
		return toLocalStateValidationResult(await this.store.validateSnapshot(snapshot));
	}

	async restoreSnapshot(command: LocalStateRestoreCommand): Promise<LocalStateRestoreResult> {
		return toLocalStateRestoreResult(
			await this.store.restoreSnapshot(command.snapshot, {
				mode: command.mode,
				dryRun: command.dryRun,
			}),
		);
	}
}

function toLocalStateSnapshot(snapshot: JsonStoreSnapshot): LocalStateSnapshot {
	return {
		version: snapshot.version,
		exportedAt: snapshot.exportedAt,
		collections: snapshot.collections.map((collection) => ({
			name: collection.name,
			records: collection.records,
		})),
	};
}

function toLocalStateValidationResult(
	result: JsonStoreSnapshotValidationResult,
): LocalStateSnapshotValidationResult {
	return {
		valid: result.valid,
		version: result.version,
		exportedAt: result.exportedAt,
		collectionCount: result.collectionCount,
		recordCount: result.recordCount,
		collections: result.collections.map((collection) => ({ ...collection })),
		issues: result.issues.map((issue) => ({ ...issue })),
	};
}

function toLocalStateRestoreResult(result: JsonStoreRestoreResult): LocalStateRestoreResult {
	return {
		...toLocalStateValidationResult(result),
		mode: result.mode,
		dryRun: result.dryRun,
		restoredAt: result.restoredAt,
	};
}
