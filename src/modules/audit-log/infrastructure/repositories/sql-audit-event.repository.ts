import { Inject, Injectable } from '@nestjs/common';

import type { AuditEventFilter } from '@/modules/audit-log/application/types/audit-event-filter.interface';
import type { AuditEventRepository } from '@/modules/audit-log/application/types/audit-event-repository.interface';
import type { RowReader } from '@/platform/database/sql/row-reader';
import type { SqlValue } from '@/platform/database/sql/sql-database.port';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { PaginatedResult, PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { AuditEvent } from '@/modules/audit-log/domain/audit-event.entity';
import { auditActions } from '@/modules/audit-log/domain/types/audit-action.type';
import {
	type AuditActorState,
	auditActorTypes,
} from '@/modules/audit-log/domain/types/audit-actor-state.interface';
import {
	type AuditSubjectState,
	auditSubjectTypes,
} from '@/modules/audit-log/domain/types/audit-subject-state.interface';
import { queryPage } from '@/platform/database/sql/pagination';
import { readRows, toIsoText, toJsonText } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { insertRowIfAbsent } from '@/platform/database/sql/upsert';

/**
 * Append-only audit log. Rows are never updated, and they deliberately outlive their project so a
 * deleted project's history stays reviewable.
 */
@Injectable()
export class SqlAuditEventRepository implements AuditEventRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async append(event: AuditEvent): Promise<void> {
		const state = event.toState();
		await insertRowIfAbsent(
			this.database,
			{ table: 'audit_events', key: ['id'] },
			{
				id: state.id,
				project_id: state.projectId,
				action: state.action,
				actor_type: state.actor.type,
				actor_id: state.actor.id ?? null,
				actor_display_name: state.actor.displayName ?? null,
				subject_type: state.subject.type,
				subject_id: state.subject.id ?? null,
				summary: state.summary,
				metadata: toJsonText(state.metadata),
				occurred_at: toIsoText(state.occurredAt),
			},
		);
	}

	async listAll(
		filter: AuditEventFilter,
		input: PaginationInput,
	): Promise<PaginatedResult<AuditEvent>> {
		const conditions: string[] = [];
		const params: SqlValue[] = [];
		if (filter.actorId !== undefined) {
			conditions.push('actor_id = ?');
			params.push(filter.actorId);
		}
		if (filter.action !== undefined) {
			conditions.push('action = ?');
			params.push(filter.action);
		}
		if (filter.targetId !== undefined) {
			conditions.push('(subject_id = ? OR project_id = ?)');
			params.push(filter.targetId, filter.targetId);
		}
		const { rows, meta } = await queryPage(this.database, {
			select: '*',
			from: 'audit_events',
			...(conditions.length === 0 ? {} : { where: conditions.join(' AND '), params }),
			orderBy: 'occurred_at DESC, id',
			page: input,
		});
		return { items: readRows(rows, toAuditEvent), meta };
	}

	async listByProjectId(
		projectId: EntityId,
		input: PaginationInput,
	): Promise<PaginatedResult<AuditEvent>> {
		const { rows, meta } = await queryPage(this.database, {
			select: '*',
			from: 'audit_events',
			where: 'project_id = ?',
			params: [projectId],
			orderBy: 'occurred_at DESC, id',
			page: input,
		});
		return { items: readRows(rows, toAuditEvent), meta };
	}
}

function toAuditEvent(row: RowReader): AuditEvent {
	const actorId = row.nullableEntityId('actor_id');
	const actorDisplayName = row.nullableText('actor_display_name');
	const subjectId = row.nullableEntityId('subject_id');

	const actor: AuditActorState = {
		type: row.oneOf('actor_type', auditActorTypes),
		...(actorId === null ? {} : { id: actorId }),
		...(actorDisplayName === null ? {} : { displayName: actorDisplayName }),
	};
	const subject: AuditSubjectState = {
		type: row.oneOf('subject_type', auditSubjectTypes),
		...(subjectId === null ? {} : { id: subjectId }),
	};

	return AuditEvent.create({
		id: row.entityId('id'),
		projectId: row.nullableEntityId('project_id'),
		action: row.oneOf('action', auditActions),
		actor,
		subject,
		summary: row.text('summary'),
		metadata: row.jsonObject('metadata'),
		occurredAt: row.date('occurred_at'),
	});
}
