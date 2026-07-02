import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import { parseJsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { CommentThreadRepository } from '@/modules/comments/application/types/comment-thread-repository.interface';
import { CommentThread } from '@/modules/comments/domain/comment-thread.entity';
import type { CommentAuthorState } from '@/modules/comments/domain/types/comment-author-state.interface';
import type { CommentResourceState } from '@/modules/comments/domain/types/comment-resource-state.interface';
import type { CommentThreadState } from '@/modules/comments/domain/types/comment-thread-state.interface';

const commentThreadsCollection = parseJsonStoreCollectionKey('comment-threads');

interface StoredCommentThreadRecord {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly resource: CommentResourceState;
	readonly author: CommentAuthorState;
	readonly body: string;
	readonly resolved: boolean;
	readonly resolvedBy: CommentAuthorState | null;
	readonly resolvedAt: string | null;
	readonly createdAt: string;
	readonly updatedAt: string;
}

/** Restart-safe JSON repository for project comments until SQL adapters are wired. */
@Injectable()
export class JsonFileCommentThreadRepository implements CommentThreadRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async save(thread: CommentThread): Promise<void> {
		const record = toStoredRecord(thread.toState());
		await this.store.mutateCollection<StoredCommentThreadRecord>(
			commentThreadsCollection,
			(records) => {
				const withoutCurrent = records.filter((candidate) => candidate.id !== record.id);
				return [...withoutCurrent, record];
			},
		);
	}

	async findById(threadId: EntityId): Promise<CommentThread | null> {
		const records =
			await this.store.readCollection<StoredCommentThreadRecord>(commentThreadsCollection);
		const record = records.find((candidate) => candidate.id === threadId);
		return record === undefined ? null : CommentThread.rehydrate(toState(record));
	}

	async listByProject(input: {
		readonly projectId: EntityId;
		readonly includeResolved: boolean;
		readonly resourceKey?: string;
	}): Promise<readonly CommentThread[]> {
		const records =
			await this.store.readCollection<StoredCommentThreadRecord>(commentThreadsCollection);
		return records
			.filter((candidate) => candidate.projectId === input.projectId)
			.filter((candidate) => input.includeResolved || !candidate.resolved)
			.filter(
				(candidate) =>
					input.resourceKey === undefined || candidate.resource.key === input.resourceKey,
			)
			.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
			.map((record) => CommentThread.rehydrate(toState(record)));
	}

	async delete(threadId: EntityId): Promise<boolean> {
		let deleted = false;
		await this.store.mutateCollection<StoredCommentThreadRecord>(
			commentThreadsCollection,
			(records) => {
				const nextRecords = records.filter((candidate) => candidate.id !== threadId);
				deleted = nextRecords.length !== records.length;
				return nextRecords;
			},
		);
		return deleted;
	}

	async deleteByProject(projectId: EntityId): Promise<void> {
		await this.store.mutateCollection<StoredCommentThreadRecord>(
			commentThreadsCollection,
			(records) => records.filter((candidate) => candidate.projectId !== projectId),
		);
	}
}

function toStoredRecord(state: CommentThreadState): StoredCommentThreadRecord {
	return {
		id: state.id,
		projectId: state.projectId,
		resource: { ...state.resource },
		author: { ...state.author },
		body: state.body,
		resolved: state.resolved,
		resolvedBy: state.resolvedBy === null ? null : { ...state.resolvedBy },
		resolvedAt: state.resolvedAt === null ? null : state.resolvedAt.toISOString(),
		createdAt: state.createdAt.toISOString(),
		updatedAt: state.updatedAt.toISOString(),
	};
}

function toState(record: StoredCommentThreadRecord): CommentThreadState {
	return {
		id: record.id,
		projectId: record.projectId,
		resource: { ...record.resource },
		author: { ...record.author },
		body: record.body,
		resolved: record.resolved,
		resolvedBy: record.resolvedBy === null ? null : { ...record.resolvedBy },
		resolvedAt: record.resolvedAt === null ? null : new Date(record.resolvedAt),
		createdAt: new Date(record.createdAt),
		updatedAt: new Date(record.updatedAt),
	};
}
