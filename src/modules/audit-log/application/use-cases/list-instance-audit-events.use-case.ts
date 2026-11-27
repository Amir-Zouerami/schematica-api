import { Inject, Injectable } from '@nestjs/common';

import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { InstanceAuthorizer } from '@/shared/application/types/instance-authorizer.interface';
import type { PaginationInput } from '@/shared/application/types/pagination.type';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { INSTANCE_AUTHORIZER } from '@/shared/application/tokens/instance-authorizer.token';

import type { AuditEventFilter } from '../types/audit-event-filter.interface';
import type { AuditEventRepository } from '../types/audit-event-repository.interface';
import type { ListAuditEventsResult } from '../types/list-audit-events.result';

import { AUDIT_EVENT_REPOSITORY } from '../tokens/audit-log.tokens';

export interface ListInstanceAuditEventsQuery extends PaginationInput {
	readonly actor: AuthenticatedActor;
	readonly filter: AuditEventFilter;
}

/** The audit trail across every project, for administrators. */
@Injectable()
export class ListInstanceAuditEventsUseCase implements UseCase<
	ListInstanceAuditEventsQuery,
	ListAuditEventsResult
> {
	constructor(
		@Inject(INSTANCE_AUTHORIZER)
		private readonly instance: InstanceAuthorizer,
		@Inject(AUDIT_EVENT_REPOSITORY)
		private readonly auditEvents: AuditEventRepository,
	) {}

	async execute(query: ListInstanceAuditEventsQuery): Promise<ListAuditEventsResult> {
		await this.instance.requireAdmin(query.actor);
		return this.auditEvents.listAll(query.filter, {
			page: query.page,
			pageSize: query.pageSize,
		});
	}
}
