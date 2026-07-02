import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import { parseJsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ExportJobRepository } from '@/modules/exports/application/types/export-job-repository.interface';
import { ExportJob } from '@/modules/exports/domain/export-job.entity';
import type { ExportedArtifactState } from '@/modules/exports/domain/types/exported-artifact-state.interface';
import type { ExportJobState } from '@/modules/exports/domain/types/export-job-state.interface';

const exportJobsCollection = parseJsonStoreCollectionKey('export-jobs');

interface StoredExportJobRecord {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly actorUserId: EntityId;
	readonly status: 'completed';
	readonly artifact: ExportedArtifactState;
	readonly createdAt: string;
}

/**
 * Restart-safe export-job repository. It stores the generated artifact content alongside metadata so
 * users can download exactly what was produced even after plugins or project documents change.
 */
@Injectable()
export class JsonFileExportJobRepository implements ExportJobRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async save(exportJob: ExportJob): Promise<void> {
		const record = toStoredExportJobRecord(exportJob.toState());
		await this.store.mutateCollection<StoredExportJobRecord>(
			exportJobsCollection,
			(records) => [...records.filter((candidate) => candidate.id !== record.id), record],
		);
	}

	async findById(exportJobId: EntityId): Promise<ExportJob | null> {
		const records =
			await this.store.readCollection<StoredExportJobRecord>(exportJobsCollection);
		const record = records.find((candidate) => candidate.id === exportJobId);
		return record === undefined ? null : ExportJob.rehydrate(toExportJobState(record));
	}

	async listByProjectId(projectId: EntityId): Promise<readonly ExportJob[]> {
		const records =
			await this.store.readCollection<StoredExportJobRecord>(exportJobsCollection);
		return records
			.filter((candidate) => candidate.projectId === projectId)
			.sort(compareExportJobRecordsByHistoryOrder)
			.map((record) => ExportJob.rehydrate(toExportJobState(record)));
	}

	async deleteByProject(projectId: EntityId): Promise<void> {
		await this.store.mutateCollection<StoredExportJobRecord>(exportJobsCollection, (records) =>
			records.filter((candidate) => candidate.projectId !== projectId),
		);
	}
}

function toStoredExportJobRecord(state: ExportJobState): StoredExportJobRecord {
	return {
		id: state.id,
		projectId: state.projectId,
		actorUserId: state.actorUserId,
		status: state.status,
		artifact: cloneJson(state.artifact),
		createdAt: state.createdAt.toISOString(),
	};
}

function toExportJobState(record: StoredExportJobRecord): ExportJobState {
	return {
		id: record.id,
		projectId: record.projectId,
		actorUserId: record.actorUserId,
		status: record.status,
		artifact: normalizeExportedArtifactState(record.artifact),
		createdAt: new Date(record.createdAt),
	};
}

function cloneJson<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

function normalizeExportedArtifactState(artifact: ExportedArtifactState): ExportedArtifactState {
	const cloned = cloneJson(artifact);
	return {
		...cloned,
		metadata: {
			...cloned.metadata,
			sourceDocumentRevision: cloned.metadata.sourceDocumentRevision ?? 0,
			sourceDocumentEtag:
				cloned.metadata.sourceDocumentEtag ?? 'W/\"api-document-revision-0\"',
		},
	};
}

function compareExportJobRecordsByHistoryOrder(
	left: StoredExportJobRecord,
	right: StoredExportJobRecord,
): number {
	const createdAtComparison = right.createdAt.localeCompare(left.createdAt);
	return createdAtComparison === 0 ? left.id.localeCompare(right.id) : createdAtComparison;
}
