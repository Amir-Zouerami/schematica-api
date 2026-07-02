import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import { parseJsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import { ProjectInvitation } from '@/modules/project-invitations/domain/project-invitation.entity';
import type { ProjectInvitationInviterState } from '@/modules/project-invitations/domain/types/project-invitation-inviter-state.interface';
import type { ProjectInvitationState } from '@/modules/project-invitations/domain/types/project-invitation-state.interface';
import type { ProjectInvitationStatus } from '@/modules/project-invitations/domain/types/project-invitation-status.type';
import type { ProjectInvitationRepository } from '@/modules/project-invitations/application/types/project-invitation-repository.interface';

const projectInvitationsCollection = parseJsonStoreCollectionKey('project-invitations');

interface StoredProjectInvitationRecord {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly email: string;
	readonly role: ProjectRole;
	readonly status: ProjectInvitationStatus;
	readonly inviter: ProjectInvitationInviterState;
	readonly acceptedByUserId: EntityId | null;
	readonly expiresAt: string;
	readonly createdAt: string;
	readonly updatedAt: string;
	readonly acceptedAt: string | null;
	readonly revokedAt: string | null;
}

/** Durable local invitation repository with project/email uniqueness semantics matching SQL indexes. */
@Injectable()
export class JsonFileProjectInvitationRepository implements ProjectInvitationRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async findById(invitationId: EntityId): Promise<ProjectInvitation | null> {
		const records = await this.store.readCollection<StoredProjectInvitationRecord>(
			projectInvitationsCollection,
		);
		const record = records.find((candidate) => candidate.id === invitationId);
		return record === undefined ? null : ProjectInvitation.rehydrate(toState(record));
	}

	async findPendingByProjectAndEmail(
		projectId: EntityId,
		email: string,
		now: Date,
	): Promise<ProjectInvitation | null> {
		const records = await this.store.readCollection<StoredProjectInvitationRecord>(
			projectInvitationsCollection,
		);
		const record = records.find(
			(candidate) =>
				candidate.projectId === projectId &&
				candidate.email === email &&
				candidate.status === 'pending' &&
				candidate.expiresAt > now.toISOString(),
		);
		return record === undefined ? null : ProjectInvitation.rehydrate(toState(record));
	}

	async listByProject(projectId: EntityId): Promise<readonly ProjectInvitation[]> {
		const records = await this.store.readCollection<StoredProjectInvitationRecord>(
			projectInvitationsCollection,
		);
		return records
			.filter((candidate) => candidate.projectId === projectId)
			.sort((left, right) => right.createdAt.localeCompare(left.createdAt))
			.map((record) => ProjectInvitation.rehydrate(toState(record)));
	}

	async listPendingByEmail(email: string, now: Date): Promise<readonly ProjectInvitation[]> {
		const nowIso = now.toISOString();
		const records = await this.store.readCollection<StoredProjectInvitationRecord>(
			projectInvitationsCollection,
		);
		return records
			.filter(
				(candidate) =>
					candidate.email === email &&
					candidate.status === 'pending' &&
					candidate.expiresAt > nowIso,
			)
			.sort((left, right) => right.createdAt.localeCompare(left.createdAt))
			.map((record) => ProjectInvitation.rehydrate(toState(record)));
	}

	async save(invitation: ProjectInvitation): Promise<void> {
		const record = toStoredRecord(invitation.toState());
		await this.store.mutateCollection<StoredProjectInvitationRecord>(
			projectInvitationsCollection,
			(records) => {
				const withoutCurrent = records.filter((candidate) => candidate.id !== record.id);
				return [...withoutCurrent, record];
			},
		);
	}

	async deleteByProject(projectId: EntityId): Promise<void> {
		await this.store.mutateCollection<StoredProjectInvitationRecord>(
			projectInvitationsCollection,
			(records) => records.filter((candidate) => candidate.projectId !== projectId),
		);
	}
}

function toStoredRecord(state: ProjectInvitationState): StoredProjectInvitationRecord {
	return {
		id: state.id,
		projectId: state.projectId,
		email: state.email,
		role: state.role,
		status: state.status,
		inviter: { ...state.inviter },
		acceptedByUserId: state.acceptedByUserId,
		expiresAt: state.expiresAt.toISOString(),
		createdAt: state.createdAt.toISOString(),
		updatedAt: state.updatedAt.toISOString(),
		acceptedAt: state.acceptedAt === null ? null : state.acceptedAt.toISOString(),
		revokedAt: state.revokedAt === null ? null : state.revokedAt.toISOString(),
	};
}

function toState(record: StoredProjectInvitationRecord): ProjectInvitationState {
	return {
		id: record.id,
		projectId: record.projectId,
		email: record.email,
		role: record.role,
		status: record.status,
		inviter: { ...record.inviter },
		acceptedByUserId: record.acceptedByUserId,
		expiresAt: new Date(record.expiresAt),
		createdAt: new Date(record.createdAt),
		updatedAt: new Date(record.updatedAt),
		acceptedAt: record.acceptedAt === null ? null : new Date(record.acceptedAt),
		revokedAt: record.revokedAt === null ? null : new Date(record.revokedAt),
	};
}
