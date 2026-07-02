import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import type {
	JsonStoreCollectionCompactionResult,
	JsonStoreCollectionIntegrity,
	JsonStoreCompactionResult,
	JsonStoreIntegrityIssue,
	JsonStoreIntegrityReport,
} from '@/platform/persistence/types/json-store-maintenance.interface';
import type {
	LocalStateCollectionCompactionResult,
	LocalStateCollectionIntegrity,
	LocalStateCompactionCommand,
	LocalStateCompactionResult,
	LocalStateIntegrityIssue,
	LocalStateIntegrityReport,
	LocalStateMaintenanceRepository,
} from '@/modules/admin/application/types/local-state-maintenance.interface';

/** Adapter for JSON-store maintenance workflows exposed through admin use-cases. */
@Injectable()
export class JsonFileLocalStateMaintenanceRepository implements LocalStateMaintenanceRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async checkIntegrity(): Promise<LocalStateIntegrityReport> {
		return toLocalStateIntegrityReport(await this.store.checkIntegrity());
	}

	async compact(command: LocalStateCompactionCommand): Promise<LocalStateCompactionResult> {
		return toLocalStateCompactionResult(await this.store.compact(command));
	}
}

function toLocalStateIntegrityReport(report: JsonStoreIntegrityReport): LocalStateIntegrityReport {
	return {
		...report,
		collections: report.collections.map(toLocalStateCollectionIntegrity),
		issues: report.issues.map(toLocalStateIntegrityIssue),
	};
}

function toLocalStateCollectionIntegrity(
	collection: JsonStoreCollectionIntegrity,
): LocalStateCollectionIntegrity {
	return {
		...collection,
		name: collection.name.toString(),
		issues: collection.issues.map(toLocalStateIntegrityIssue),
	};
}

function toLocalStateIntegrityIssue(issue: JsonStoreIntegrityIssue): LocalStateIntegrityIssue {
	return { ...issue };
}

function toLocalStateCompactionResult(
	result: JsonStoreCompactionResult,
): LocalStateCompactionResult {
	return {
		...result,
		integrity: toLocalStateIntegrityReport(result.integrity),
		collections: result.collections.map(toLocalStateCollectionCompactionResult),
	};
}

function toLocalStateCollectionCompactionResult(
	collection: JsonStoreCollectionCompactionResult,
): LocalStateCollectionCompactionResult {
	return {
		...collection,
		name: collection.name.toString(),
	};
}
