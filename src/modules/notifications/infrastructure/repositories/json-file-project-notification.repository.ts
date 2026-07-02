import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import { parseJsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import type { PaginatedResult } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import { ProjectNotification } from '@/modules/notifications/domain/project-notification.entity';
import type { NotificationActorState } from '@/modules/notifications/domain/types/notification-actor-state.interface';
import type { NotificationSubjectState } from '@/modules/notifications/domain/types/notification-subject-state.interface';
import type { ProjectNotificationKind } from '@/modules/notifications/domain/types/notification-kind.type';
import type { ProjectNotificationState } from '@/modules/notifications/domain/types/project-notification-state.interface';
import type {
	ListProjectNotificationsInput,
	ProjectNotificationRepository,
} from '@/modules/notifications/application/types/project-notification-repository.interface';

const projectNotificationsCollection = parseJsonStoreCollectionKey('project-notifications');

interface StoredProjectNotificationRecord {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly recipientUserId: EntityId;
	readonly kind: ProjectNotificationKind;
	readonly actor: NotificationActorState;
	readonly subject: NotificationSubjectState;
	readonly title: string;
	readonly body: string;
	readonly readAt: string | null;
	readonly createdAt: string;
	readonly updatedAt: string;
}

/** Restart-safe notification repository with the same recipient-scoped read semantics as SQL. */
@Injectable()
export class JsonFileProjectNotificationRepository implements ProjectNotificationRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async save(notification: ProjectNotification): Promise<void> {
		const record = toStoredRecord(notification.toState());
		await this.store.mutateCollection<StoredProjectNotificationRecord>(
			projectNotificationsCollection,
			(records) => {
				const withoutCurrent = records.filter((candidate) => candidate.id !== record.id);
				return [...withoutCurrent, record];
			},
		);
	}

	async saveMany(notifications: readonly ProjectNotification[]): Promise<void> {
		if (notifications.length === 0) return;

		const records = notifications.map((notification) => toStoredRecord(notification.toState()));
		const recordIds = new Set(records.map((record) => record.id));
		await this.store.mutateCollection<StoredProjectNotificationRecord>(
			projectNotificationsCollection,
			(currentRecords) => {
				const withoutCurrent = currentRecords.filter(
					(candidate) => !recordIds.has(candidate.id),
				);
				return [...withoutCurrent, ...records];
			},
		);
	}

	async findById(notificationId: EntityId): Promise<ProjectNotification | null> {
		const records = await this.store.readCollection<StoredProjectNotificationRecord>(
			projectNotificationsCollection,
		);
		const record = records.find((candidate) => candidate.id === notificationId);
		return record === undefined ? null : ProjectNotification.rehydrate(toState(record));
	}

	async listForRecipient(
		input: ListProjectNotificationsInput,
	): Promise<PaginatedResult<ProjectNotification>> {
		const records = await this.store.readCollection<StoredProjectNotificationRecord>(
			projectNotificationsCollection,
		);
		const matchingRecords = records
			.filter((candidate) => candidate.projectId === input.projectId)
			.filter((candidate) => candidate.recipientUserId === input.recipientUserId)
			.filter((candidate) => !input.unreadOnly || candidate.readAt === null)
			.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
		const start = (input.page - 1) * input.pageSize;
		const items = matchingRecords
			.slice(start, start + input.pageSize)
			.map((record) => ProjectNotification.rehydrate(toState(record)));
		const totalItems = matchingRecords.length;

		return {
			items,
			meta: {
				page: input.page,
				pageSize: input.pageSize,
				totalItems,
				totalPages: Math.max(1, Math.ceil(totalItems / input.pageSize)),
			},
		};
	}

	async countUnreadByProject(projectId: EntityId, recipientUserId: EntityId): Promise<number> {
		const records = await this.store.readCollection<StoredProjectNotificationRecord>(
			projectNotificationsCollection,
		);
		return records.filter(
			(candidate) =>
				candidate.projectId === projectId &&
				candidate.recipientUserId === recipientUserId &&
				candidate.readAt === null,
		).length;
	}

	async markAllRead(
		projectId: EntityId,
		recipientUserId: EntityId,
		readAt: Date,
	): Promise<number> {
		let updatedCount = 0;
		const readAtIso = readAt.toISOString();
		await this.store.mutateCollection<StoredProjectNotificationRecord>(
			projectNotificationsCollection,
			(records) =>
				records.map((record) => {
					if (
						record.projectId !== projectId ||
						record.recipientUserId !== recipientUserId ||
						record.readAt !== null
					) {
						return record;
					}

					updatedCount += 1;
					return { ...record, readAt: readAtIso, updatedAt: readAtIso };
				}),
		);
		return updatedCount;
	}

	async deleteByProject(projectId: EntityId): Promise<void> {
		await this.store.mutateCollection<StoredProjectNotificationRecord>(
			projectNotificationsCollection,
			(records) => records.filter((candidate) => candidate.projectId !== projectId),
		);
	}
}

function toStoredRecord(state: ProjectNotificationState): StoredProjectNotificationRecord {
	return {
		id: state.id,
		projectId: state.projectId,
		recipientUserId: state.recipientUserId,
		kind: state.kind,
		actor: { ...state.actor },
		subject: {
			type: state.subject.type,
			id: state.subject.id,
			resource: { ...state.subject.resource },
		},
		title: state.title,
		body: state.body,
		readAt: state.readAt === null ? null : state.readAt.toISOString(),
		createdAt: state.createdAt.toISOString(),
		updatedAt: state.updatedAt.toISOString(),
	};
}

function toState(record: StoredProjectNotificationRecord): ProjectNotificationState {
	return {
		id: record.id,
		projectId: record.projectId,
		recipientUserId: record.recipientUserId,
		kind: record.kind,
		actor: { ...record.actor },
		subject: {
			type: record.subject.type,
			id: record.subject.id,
			resource: { ...record.subject.resource },
		},
		title: record.title,
		body: record.body,
		readAt: record.readAt === null ? null : new Date(record.readAt),
		createdAt: new Date(record.createdAt),
		updatedAt: new Date(record.updatedAt),
	};
}
