import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import { parseJsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import type { PaginatedResult, PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import { Project } from '@/modules/projects/domain/project.entity';
import type { ProjectState } from '@/modules/projects/domain/types/project-state.interface';
import type { ProjectValidationSettings } from '@/modules/projects/domain/types/project-validation-settings.interface';

const projectsCollection = parseJsonStoreCollectionKey('projects');
const defaultStoredValidation: ProjectValidationSettings = { lintPolicy: 'warn' };

interface StoredProjectRecord {
	readonly id: EntityId;
	readonly name: string;
	readonly description: string | null;
	readonly validation?: Partial<ProjectValidationSettings>;
	readonly createdAt: string;
	readonly updatedAt: string;
}

/**
 * Restart-safe local project repository. It persists the domain state as JSON records while keeping
 * the application layer isolated from the temporary storage mechanism and future SQL schema.
 */
@Injectable()
export class JsonFileProjectRepository implements ProjectRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async save(project: Project): Promise<void> {
		const record = toStoredProjectRecord(project.toState());
		await this.store.mutateCollection<StoredProjectRecord>(projectsCollection, (records) => {
			const withoutCurrent = records.filter((candidate) => candidate.id !== record.id);
			return [...withoutCurrent, record];
		});
	}

	async findById(projectId: EntityId): Promise<Project | null> {
		const records = await this.store.readCollection<StoredProjectRecord>(projectsCollection);
		const record = records.find((candidate) => candidate.id === projectId);
		return record === undefined ? null : Project.rehydrate(toProjectState(record));
	}

	async list(input: PaginationInput): Promise<PaginatedResult<Project>> {
		const records = await this.store.readCollection<StoredProjectRecord>(projectsCollection);
		return paginateProjects(records.map(toProjectState), input);
	}

	async listByIds(
		projectIds: readonly EntityId[],
		input: PaginationInput,
	): Promise<PaginatedResult<Project>> {
		const allowedProjectIds = new Set(projectIds);
		const records = await this.store.readCollection<StoredProjectRecord>(projectsCollection);
		return paginateProjects(
			records.map(toProjectState).filter((project) => allowedProjectIds.has(project.id)),
			input,
		);
	}

	async delete(projectId: EntityId): Promise<boolean> {
		let deleted = false;
		await this.store.mutateCollection<StoredProjectRecord>(projectsCollection, (records) => {
			const nextRecords = records.filter((candidate) => candidate.id !== projectId);
			deleted = nextRecords.length !== records.length;
			return nextRecords;
		});
		return deleted;
	}
}

function paginateProjects(
	projects: readonly ProjectState[],
	input: PaginationInput,
): PaginatedResult<Project> {
	const sortedProjects = [...projects].sort(
		(left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
	);
	const offset = (input.page - 1) * input.pageSize;
	const pageItems = sortedProjects.slice(offset, offset + input.pageSize);
	const totalItems = sortedProjects.length;
	const totalPages = Math.max(1, Math.ceil(totalItems / input.pageSize));

	return {
		items: pageItems.map((state) => Project.rehydrate(state)),
		meta: {
			page: input.page,
			pageSize: input.pageSize,
			totalItems,
			totalPages,
		},
	};
}

function toStoredProjectRecord(state: ProjectState): StoredProjectRecord {
	return {
		id: state.id,
		name: state.name,
		description: state.description,
		validation: { ...state.validation },
		createdAt: state.createdAt.toISOString(),
		updatedAt: state.updatedAt.toISOString(),
	};
}

function toProjectState(record: StoredProjectRecord): ProjectState {
	return {
		id: record.id,
		name: record.name,
		description: record.description,
		validation: { ...defaultStoredValidation, ...record.validation },
		createdAt: new Date(record.createdAt),
		updatedAt: new Date(record.updatedAt),
	};
}
