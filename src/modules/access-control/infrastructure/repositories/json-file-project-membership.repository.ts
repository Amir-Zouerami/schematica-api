import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import { parseJsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import type { ProjectMembershipState } from '@/modules/access-control/domain/types/project-membership-state.interface';
import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';

const membershipsCollection = parseJsonStoreCollectionKey('project-memberships');

interface StoredProjectMembershipRecord {
	readonly projectId: EntityId;
	readonly userId: EntityId;
	readonly role: ProjectRole;
	readonly createdAt: string;
	readonly updatedAt: string;
}

function membershipKey(projectId: EntityId, userId: EntityId): string {
	return `${projectId}:${userId}`;
}

/**
 * Restart-safe membership repository. It preserves the same projectId+userId uniqueness semantics
 * that the future SQL repository will enforce with a unique index.
 */
@Injectable()
export class JsonFileProjectMembershipRepository implements ProjectMembershipRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async save(membership: ProjectMembership): Promise<void> {
		const record = toStoredProjectMembershipRecord(membership.toState());
		await this.store.mutateCollection<StoredProjectMembershipRecord>(
			membershipsCollection,
			(records) => {
				const currentKey = membershipKey(record.projectId, record.userId);
				return [
					...records.filter(
						(candidate) =>
							membershipKey(candidate.projectId, candidate.userId) !== currentKey,
					),
					record,
				];
			},
		);
	}

	async findByProjectAndUser(
		projectId: EntityId,
		userId: EntityId,
	): Promise<ProjectMembership | null> {
		const records =
			await this.store.readCollection<StoredProjectMembershipRecord>(membershipsCollection);
		const record = records.find(
			(candidate) => candidate.projectId === projectId && candidate.userId === userId,
		);
		return record === undefined
			? null
			: ProjectMembership.rehydrate(toProjectMembershipState(record));
	}

	async listByProjectId(projectId: EntityId): Promise<readonly ProjectMembership[]> {
		const records =
			await this.store.readCollection<StoredProjectMembershipRecord>(membershipsCollection);
		return records
			.filter((membership) => membership.projectId === projectId)
			.map(toProjectMembershipState)
			.sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime())
			.map((state) => ProjectMembership.rehydrate(state));
	}

	async listProjectIdsByUser(userId: EntityId): Promise<readonly EntityId[]> {
		const records =
			await this.store.readCollection<StoredProjectMembershipRecord>(membershipsCollection);
		return records
			.filter((membership) => membership.userId === userId)
			.map((membership) => membership.projectId);
	}

	async deleteByProjectAndUser(projectId: EntityId, userId: EntityId): Promise<void> {
		await this.store.mutateCollection<StoredProjectMembershipRecord>(
			membershipsCollection,
			(records) =>
				records.filter(
					(membership) =>
						membership.projectId !== projectId || membership.userId !== userId,
				),
		);
	}

	async deleteByProjectId(projectId: EntityId): Promise<void> {
		await this.store.mutateCollection<StoredProjectMembershipRecord>(
			membershipsCollection,
			(records) => records.filter((membership) => membership.projectId !== projectId),
		);
	}
}

function toStoredProjectMembershipRecord(
	state: ProjectMembershipState,
): StoredProjectMembershipRecord {
	return {
		projectId: state.projectId,
		userId: state.userId,
		role: state.role,
		createdAt: state.createdAt.toISOString(),
		updatedAt: state.updatedAt.toISOString(),
	};
}

function toProjectMembershipState(record: StoredProjectMembershipRecord): ProjectMembershipState {
	return {
		projectId: record.projectId,
		userId: record.userId,
		role: record.role,
		createdAt: new Date(record.createdAt),
		updatedAt: new Date(record.updatedAt),
	};
}
