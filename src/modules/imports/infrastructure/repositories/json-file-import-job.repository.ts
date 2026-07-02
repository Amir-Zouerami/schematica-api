import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import { parseJsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { ImportJobRepository } from '@/modules/imports/application/types/import-job-repository.interface';
import { ImportJob } from '@/modules/imports/domain/import-job.entity';
import type { ImportJobState } from '@/modules/imports/domain/types/import-job-state.interface';
import type { ImportJobStatus } from '@/modules/imports/domain/types/import-job-status.type';
import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';
import type { ImportWarning } from '@/modules/imports/domain/types/import-warning.interface';

const importJobsCollection = parseJsonStoreCollectionKey('import-jobs');

interface StoredImportJobRecord {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly sourceFormat: ImportSourceFormat;
	readonly status: ImportJobStatus;
	readonly document: OpenApiDocumentState;
	readonly warnings: readonly ImportWarning[];
	readonly createdAt: string;
	readonly appliedAt: string | null;
}

/**
 * Restart-safe import-job repository. Preview/apply remains deterministic after a process restart
 * because the normalized OpenAPI snapshot is stored at preview time.
 */
@Injectable()
export class JsonFileImportJobRepository implements ImportJobRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async save(importJob: ImportJob): Promise<void> {
		const record = toStoredImportJobRecord(importJob.toState());
		await this.store.mutateCollection<StoredImportJobRecord>(
			importJobsCollection,
			(records) => [...records.filter((candidate) => candidate.id !== record.id), record],
		);
	}

	async findById(importJobId: EntityId): Promise<ImportJob | null> {
		const records =
			await this.store.readCollection<StoredImportJobRecord>(importJobsCollection);
		const record = records.find((candidate) => candidate.id === importJobId);
		return record === undefined ? null : ImportJob.rehydrate(toImportJobState(record));
	}

	async listByProjectId(projectId: EntityId): Promise<readonly ImportJob[]> {
		const records =
			await this.store.readCollection<StoredImportJobRecord>(importJobsCollection);
		return records
			.filter((candidate) => candidate.projectId === projectId)
			.sort(compareImportJobRecordsByHistoryOrder)
			.map((record) => ImportJob.rehydrate(toImportJobState(record)));
	}
}

function toStoredImportJobRecord(state: ImportJobState): StoredImportJobRecord {
	return {
		id: state.id,
		projectId: state.projectId,
		sourceFormat: state.sourceFormat,
		status: state.status,
		document: cloneJson(state.document),
		warnings: cloneJson(state.warnings),
		createdAt: state.createdAt.toISOString(),
		appliedAt: state.appliedAt?.toISOString() ?? null,
	};
}

function toImportJobState(record: StoredImportJobRecord): ImportJobState {
	return {
		id: record.id,
		projectId: record.projectId,
		sourceFormat: record.sourceFormat,
		status: record.status,
		document: cloneJson(record.document),
		warnings: cloneJson(record.warnings),
		createdAt: new Date(record.createdAt),
		appliedAt: record.appliedAt === null ? null : new Date(record.appliedAt),
	};
}

function cloneJson<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

function compareImportJobRecordsByHistoryOrder(
	left: StoredImportJobRecord,
	right: StoredImportJobRecord,
): number {
	const createdAtComparison = right.createdAt.localeCompare(left.createdAt);
	return createdAtComparison === 0 ? left.id.localeCompare(right.id) : createdAtComparison;
}
