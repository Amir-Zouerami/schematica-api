import type { AuditEvent } from '@/modules/audit-log/domain/audit-event.entity';
import type { AuditEventState } from '@/modules/audit-log/domain/types/audit-event-state.interface';
import type { PaginatedResult } from '@/shared/application/types/pagination.type';

import type { AuditEventListResponseDto } from '../dto/audit-event-list-response.dto';
import type { AuditEventResponseDto } from '../dto/audit-event-response.dto';

export function toAuditEventResponseDto(event: AuditEvent): AuditEventResponseDto {
	const state = event.toState();
	return toAuditEventStateResponseDto(state);
}

export function toAuditEventListResponseDto(
	result: PaginatedResult<AuditEvent>,
): AuditEventListResponseDto {
	return {
		items: result.items.map(toAuditEventResponseDto),
		meta: result.meta,
	};
}

function toAuditEventStateResponseDto(state: AuditEventState): AuditEventResponseDto {
	return {
		id: state.id,
		projectId: state.projectId,
		action: state.action,
		actor: {
			type: state.actor.type,
			...(state.actor.id === undefined ? {} : { id: state.actor.id }),
			...(state.actor.displayName === undefined
				? {}
				: { displayName: state.actor.displayName }),
		},
		subject: {
			type: state.subject.type,
			...(state.subject.id === undefined ? {} : { id: state.subject.id }),
		},
		summary: state.summary,
		metadata: state.metadata,
		occurredAt: state.occurredAt.toISOString(),
	};
}
