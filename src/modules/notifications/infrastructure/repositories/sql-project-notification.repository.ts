import { Inject, Injectable } from '@nestjs/common';

import type { InboxInput } from '@/modules/notifications/application/types/project-notification-repository.interface';
import type {
	ListProjectNotificationsInput,
	ProjectNotificationRepository,
} from '@/modules/notifications/application/types/project-notification-repository.interface';
import type { RowReader } from '@/platform/database/sql/row-reader';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { PaginatedResult } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import {
	toResourceColumns,
	toResourceState,
} from '@/modules/comments/infrastructure/repositories/comment-resource.columns';
import { ProjectNotification } from '@/modules/notifications/domain/project-notification.entity';
import { projectNotificationKinds } from '@/modules/notifications/domain/types/notification-kind.type';
import { placeholders } from '@/platform/database/sql/pagination';
import { queryPage } from '@/platform/database/sql/pagination';
import {
	readCount,
	readOptionalRow,
	readRows,
	toIsoText,
	toNullableIsoText,
} from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';

const subjectTypes = ['comment_thread'] as const;

/** Notifications are recipient-scoped: every read is filtered by project and recipient. */
@Injectable()
export class SqlProjectNotificationRepository implements ProjectNotificationRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async save(notification: ProjectNotification): Promise<void> {
		await this.upsert(notification);
	}

	async saveMany(notifications: readonly ProjectNotification[]): Promise<void> {
		if (notifications.length === 0) return;
		await this.database.transaction(async () => {
			for (const notification of notifications) await this.upsert(notification);
		});
	}

	async findById(notificationId: EntityId): Promise<ProjectNotification | null> {
		const rows = await this.database.all('SELECT * FROM project_notifications WHERE id = ?', [
			notificationId,
		]);
		return readOptionalRow(rows, toNotification);
	}

	async listForRecipient(
		input: ListProjectNotificationsInput,
	): Promise<PaginatedResult<ProjectNotification>> {
		const { rows, meta } = await queryPage(this.database, {
			select: '*',
			from: 'project_notifications',
			where: `project_id = ? AND recipient_user_id = ?${input.unreadOnly ? ' AND read_at IS NULL' : ''}`,
			params: [input.projectId, input.recipientUserId],
			orderBy: 'created_at DESC, id',
			page: input,
		});
		return { items: readRows(rows, toNotification), meta };
	}

	async countUnreadByProject(projectId: EntityId, recipientUserId: EntityId): Promise<number> {
		const rows = await this.database.all(
			'SELECT COUNT(*) AS total FROM project_notifications WHERE project_id = ? AND recipient_user_id = ? AND read_at IS NULL',
			[projectId, recipientUserId],
		);
		return readCount(rows);
	}

	markAllRead(projectId: EntityId, recipientUserId: EntityId, readAt: Date): Promise<number> {
		const instant = toIsoText(readAt);
		return this.database.run(
			'UPDATE project_notifications SET read_at = ?, updated_at = ? WHERE project_id = ? AND recipient_user_id = ? AND read_at IS NULL',
			[instant, instant, projectId, recipientUserId],
		);
	}

	async listInbox(input: InboxInput): Promise<PaginatedResult<ProjectNotification>> {
		if (input.projectIds.length === 0) {
			return {
				items: [],
				meta: { page: input.page, pageSize: input.pageSize, totalItems: 0, totalPages: 1 },
			};
		}
		const { rows, meta } = await queryPage(this.database, {
			select: '*',
			from: 'project_notifications',
			where: `${inProjects(input.projectIds)}${input.unreadOnly ? ' AND read_at IS NULL' : ''}`,
			params: [input.recipientUserId, ...input.projectIds],
			orderBy: 'created_at DESC, id',
			page: input,
		});
		return { items: readRows(rows, toNotification), meta };
	}

	async countUnreadInbox(
		recipientUserId: EntityId,
		projectIds: readonly EntityId[],
	): Promise<number> {
		if (projectIds.length === 0) return 0;
		const rows = await this.database.all(
			`SELECT COUNT(*) AS total FROM project_notifications WHERE ${inProjects(projectIds)} AND read_at IS NULL`,
			[recipientUserId, ...projectIds],
		);
		return readCount(rows);
	}

	async markInboxRead(
		recipientUserId: EntityId,
		projectIds: readonly EntityId[],
		readAt: Date,
	): Promise<number> {
		if (projectIds.length === 0) return 0;
		const instant = toIsoText(readAt);
		return this.database.run(
			`UPDATE project_notifications SET read_at = ?, updated_at = ? WHERE ${inProjects(projectIds)} AND read_at IS NULL`,
			[instant, instant, recipientUserId, ...projectIds],
		);
	}

	async deleteByProject(projectId: EntityId): Promise<void> {
		await this.database.run('DELETE FROM project_notifications WHERE project_id = ?', [
			projectId,
		]);
	}

	private async upsert(notification: ProjectNotification): Promise<void> {
		const state = notification.toState();
		await upsertRow(
			this.database,
			{ table: 'project_notifications', key: ['id'] },
			{
				id: state.id,
				project_id: state.projectId,
				recipient_user_id: state.recipientUserId,
				kind: state.kind,
				actor_user_id: state.actor.userId,
				actor_display_name: state.actor.displayName,
				actor_email: state.actor.email,
				subject_type: state.subject.type,
				subject_id: state.subject.id,
				...toResourceColumns(state.subject.resource),
				title: state.title,
				body: state.body,
				read_at: toNullableIsoText(state.readAt),
				created_at: toIsoText(state.createdAt),
				updated_at: toIsoText(state.updatedAt),
			},
		);
	}
}

const inProjects = (projectIds: readonly EntityId[]) =>
	`recipient_user_id = ? AND project_id IN (${placeholders(projectIds.length)})`;

function toNotification(row: RowReader): ProjectNotification {
	return ProjectNotification.rehydrate({
		id: row.entityId('id'),
		projectId: row.entityId('project_id'),
		recipientUserId: row.entityId('recipient_user_id'),
		kind: row.oneOf('kind', projectNotificationKinds),
		actor: {
			userId: row.entityId('actor_user_id'),
			displayName: row.text('actor_display_name'),
			email: row.nullableText('actor_email'),
		},
		subject: {
			type: row.oneOf('subject_type', subjectTypes),
			id: row.entityId('subject_id'),
			resource: toResourceState(row),
		},
		title: row.text('title'),
		body: row.text('body'),
		readAt: row.nullableDate('read_at'),
		createdAt: row.date('created_at'),
		updatedAt: row.date('updated_at'),
	});
}
