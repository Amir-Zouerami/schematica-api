import type {
	LocalStateRestoreCommand,
	LocalStateRestoreResult,
	LocalStateSnapshotValidationResult,
} from './local-state-restore.interface';
import type { LocalStateSnapshot } from './local-state-snapshot.interface';

export interface LocalStateSnapshotRepository {
	exportSnapshot(): Promise<LocalStateSnapshot>;
	validateSnapshot(snapshot: unknown): Promise<LocalStateSnapshotValidationResult>;
	restoreSnapshot(command: LocalStateRestoreCommand): Promise<LocalStateRestoreResult>;
}
