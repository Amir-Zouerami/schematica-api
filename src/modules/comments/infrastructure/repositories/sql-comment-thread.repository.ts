import { Inject, Injectable } from '@nestjs/common';

import type { CommentThreadRepository } from '@/modules/comments/application/types/comment-thread-repository.interface';
import type { CommentAuthorState } from '@/modules/comments/domain/types/comment-author-state.interface';
import type { RowReader } from '@/platform/database/sql/row-reader';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { SqlValue } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { CommentThread } from '@/modules/comments/domain/comment-thread.entity';
import {
	readOptionalRow,
	readRows,
	toIsoText,
	toNullableIsoText,
} from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';

import { toResourceColumns, toResourceState } from './comment-resource.columns';

@Injectable()
export class SqlCommentThreadRepository implements CommentThreadRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async save(thread: CommentThread): Promise<void> {
		const state = thread.toState();
		await upsertRow(
			this.database,
			{ table: 'comment_threads', key: ['id'] },
			{
				id: state.id,
				project_id: state.projectId,
				...toResourceColumns(state.resource),
				author_user_id: state.author.userId,
				author_display_name: state.author.displayName,
				author_email: state.author.email,
				body: state.body,
				resolved: state.resolved ? 1 : 0,
				resolved_by_user_id: state.resolvedBy?.userId ?? null,
				resolved_by_display_name: state.resolvedBy?.displayName ?? null,
				resolved_by_email: state.resolvedBy?.email ?? null,
				resolved_at: toNullableIsoText(state.resolvedAt),
				created_at: toIsoText(state.createdAt),
				updated_at: toIsoText(state.updatedAt),
			},
		);
	}

	async findById(threadId: EntityId): Promise<CommentThread | null> {
		const rows = await this.database.all('SELECT * FROM comment_threads WHERE id = ?', [
			threadId,
		]);
		return readOptionalRow(rows, toThread);
	}

	async listByProject(input: {
		readonly projectId: EntityId;
		readonly includeResolved: boolean;
		readonly resourceKey?: string;
	}): Promise<readonly CommentThread[]> {
		const conditions = ['project_id = ?'];
		const params: SqlValue[] = [input.projectId];
		if (!input.includeResolved) conditions.push('resolved = 0');
		if (input.resourceKey !== undefined) {
			conditions.push('resource_key = ?');
			params.push(input.resourceKey);
		}

		const rows = await this.database.all(
			`SELECT * FROM comment_threads WHERE ${conditions.join(' AND ')} ORDER BY updated_at DESC, id`,
			params,
		);
		return readRows(rows, toThread);
	}

	async delete(threadId: EntityId): Promise<boolean> {
		return (
			(await this.database.run('DELETE FROM comment_threads WHERE id = ?', [threadId])) > 0
		);
	}

	async deleteByProject(projectId: EntityId): Promise<void> {
		await this.database.run('DELETE FROM comment_threads WHERE project_id = ?', [projectId]);
	}
}

function toThread(row: RowReader): CommentThread {
	const resolvedByUserId = row.nullableEntityId('resolved_by_user_id');
	const resolvedBy: CommentAuthorState | null =
		resolvedByUserId === null
			? null
			: {
					userId: resolvedByUserId,
					displayName: row.text('resolved_by_display_name'),
					email: row.nullableText('resolved_by_email'),
				};

	return CommentThread.rehydrate({
		id: row.entityId('id'),
		projectId: row.entityId('project_id'),
		resource: toResourceState(row),
		author: {
			userId: row.entityId('author_user_id'),
			displayName: row.text('author_display_name'),
			email: row.nullableText('author_email'),
		},
		body: row.text('body'),
		resolved: row.boolean('resolved'),
		resolvedBy,
		resolvedAt: row.nullableDate('resolved_at'),
		createdAt: row.date('created_at'),
		updatedAt: row.date('updated_at'),
	});
}
