import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import { parseJsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import type { PaginatedResult, PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { AuditEventRepository } from '@/modules/audit-log/application/types/audit-event-repository.interface';
import { AuditEvent } from '@/modules/audit-log/domain/audit-event.entity';
import type { AuditAction } from '@/modules/audit-log/domain/types/audit-action.type';
import type { AuditActorState } from '@/modules/audit-log/domain/types/audit-actor-state.interface';
import type { AuditEventState } from '@/modules/audit-log/domain/types/audit-event-state.interface';
import type { AuditSubjectState } from '@/modules/audit-log/domain/types/audit-subject-state.interface';

const auditEventsCollection = parseJsonStoreCollectionKey('audit-events');

interface StoredAuditEventRecord {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly action: AuditAction;
	readonly actor: AuditActorState;
	readonly subject: AuditSubjectState;
	readonly summary: string;
	readonly metadata: Readonly<Record<string, unknown>>;
	readonly occurredAt: string;
}

/**
 * Restart-safe append-only audit repository. It appends immutable events to durable collection storage while
 * preserving the same read model and ordering expected from the later SQL adapter.
 */
@Injectable()
export class JsonFileAuditEventRepository implements AuditEventRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async append(event: AuditEvent): Promise<void> {
		const record = toStoredAuditEventRecord(event.toState());
		await this.store.mutateCollection<StoredAuditEventRecord>(
			auditEventsCollection,
			(records) => [...records, record],
		);
	}

	async listByProjectId(
		projectId: EntityId,
		input: PaginationInput,
	): Promise<PaginatedResult<AuditEvent>> {
		const records =
			await this.store.readCollection<StoredAuditEventRecord>(auditEventsCollection);
		const matchingEvents = records
			.filter((event) => event.projectId === projectId)
			.map(toAuditEventState)
			.sort((left, right) => right.occurredAt.getTime() - left.occurredAt.getTime());
		const start = (input.page - 1) * input.pageSize;
		const items = matchingEvents
			.slice(start, start + input.pageSize)
			.map((state) => AuditEvent.create(state));

		return {
			items,
			meta: {
				page: input.page,
				pageSize: input.pageSize,
				totalItems: matchingEvents.length,
				totalPages: Math.max(1, Math.ceil(matchingEvents.length / input.pageSize)),
			},
		};
	}
}

function toStoredAuditEventRecord(state: AuditEventState): StoredAuditEventRecord {
	return {
		id: state.id,
		projectId: state.projectId,
		action: state.action,
		actor: cloneJson(state.actor),
		subject: cloneJson(state.subject),
		summary: state.summary,
		metadata: cloneJson(state.metadata),
		occurredAt: state.occurredAt.toISOString(),
	};
}

function toAuditEventState(record: StoredAuditEventRecord): AuditEventState {
	return {
		id: record.id,
		projectId: record.projectId,
		action: record.action,
		actor: cloneJson(record.actor),
		subject: cloneJson(record.subject),
		summary: record.summary,
		metadata: cloneJson(record.metadata),
		occurredAt: new Date(record.occurredAt),
	};
}

function cloneJson<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}
