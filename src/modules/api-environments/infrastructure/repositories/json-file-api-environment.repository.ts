import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import { parseJsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiEnvironmentRepository } from '@/modules/api-environments/application/types/api-environment-repository.interface';
import { ApiEnvironment } from '@/modules/api-environments/domain/api-environment.entity';
import type { ApiEnvironmentState } from '@/modules/api-environments/domain/types/api-environment-state.interface';
import type { ApiEnvironmentVariableState } from '@/modules/api-environments/domain/types/api-environment-variable-state.interface';

const apiEnvironmentsCollection = parseJsonStoreCollectionKey('api-environments');

interface StoredApiEnvironmentRecord {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly name: string;
	readonly description: string | null;
	readonly variables: readonly ApiEnvironmentVariableState[];
	readonly createdAt: string;
	readonly updatedAt: string;
}

/** Restart-safe JSON repository for API environments. */
@Injectable()
export class JsonFileApiEnvironmentRepository implements ApiEnvironmentRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async save(environment: ApiEnvironment): Promise<void> {
		const record = toStoredRecord(environment.toState());
		await this.store.mutateCollection<StoredApiEnvironmentRecord>(
			apiEnvironmentsCollection,
			(records) => {
				const withoutCurrent = records.filter((candidate) => candidate.id !== record.id);
				return [...withoutCurrent, record];
			},
		);
	}

	async findById(environmentId: EntityId): Promise<ApiEnvironment | null> {
		const records =
			await this.store.readCollection<StoredApiEnvironmentRecord>(apiEnvironmentsCollection);
		const record = records.find((candidate) => candidate.id === environmentId);
		return record === undefined ? null : ApiEnvironment.rehydrate(toState(record));
	}

	async findByProjectAndName(projectId: EntityId, name: string): Promise<ApiEnvironment | null> {
		const normalized = name.trim().toLowerCase();
		const records =
			await this.store.readCollection<StoredApiEnvironmentRecord>(apiEnvironmentsCollection);
		const record = records.find(
			(candidate) =>
				candidate.projectId === projectId &&
				candidate.name.trim().toLowerCase() === normalized,
		);
		return record === undefined ? null : ApiEnvironment.rehydrate(toState(record));
	}

	async listByProject(projectId: EntityId): Promise<readonly ApiEnvironment[]> {
		const records =
			await this.store.readCollection<StoredApiEnvironmentRecord>(apiEnvironmentsCollection);
		return records
			.filter((candidate) => candidate.projectId === projectId)
			.sort((left, right) => left.name.localeCompare(right.name))
			.map((record) => ApiEnvironment.rehydrate(toState(record)));
	}

	async delete(environmentId: EntityId): Promise<boolean> {
		let deleted = false;
		await this.store.mutateCollection<StoredApiEnvironmentRecord>(
			apiEnvironmentsCollection,
			(records) => {
				const nextRecords = records.filter((candidate) => candidate.id !== environmentId);
				deleted = nextRecords.length !== records.length;
				return nextRecords;
			},
		);
		return deleted;
	}

	async deleteByProject(projectId: EntityId): Promise<void> {
		await this.store.mutateCollection<StoredApiEnvironmentRecord>(
			apiEnvironmentsCollection,
			(records) => records.filter((candidate) => candidate.projectId !== projectId),
		);
	}
}

function toStoredRecord(state: ApiEnvironmentState): StoredApiEnvironmentRecord {
	return {
		id: state.id,
		projectId: state.projectId,
		name: state.name,
		description: state.description,
		variables: state.variables.map((variable) => ({ ...variable })),
		createdAt: state.createdAt.toISOString(),
		updatedAt: state.updatedAt.toISOString(),
	};
}

function toState(record: StoredApiEnvironmentRecord): ApiEnvironmentState {
	return {
		id: record.id,
		projectId: record.projectId,
		name: record.name,
		description: record.description,
		variables: record.variables.map((variable) => ({ ...variable })),
		createdAt: new Date(record.createdAt),
		updatedAt: new Date(record.updatedAt),
	};
}
