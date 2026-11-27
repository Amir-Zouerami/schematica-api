import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { AuditEventRepository } from '@/modules/audit-log/application/types/audit-event-repository.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import {
	AuthorshipTrail,
	type OperationAuthorship,
	type OperationLocation,
} from '@/modules/activity/domain/operation-authorship';
import { AUDIT_EVENT_REPOSITORY } from '@/modules/audit-log/application/tokens/audit-log.tokens';

const pageSize = 200;

export interface GetOperationAuthorshipQuery extends OperationLocation {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
}

/** Who created a request and who changed it last, as far as the audit log knows. */
@Injectable()
export class GetOperationAuthorshipUseCase implements UseCase<
	GetOperationAuthorshipQuery,
	OperationAuthorship
> {
	constructor(
		@Inject(AUDIT_EVENT_REPOSITORY)
		private readonly auditEvents: AuditEventRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizer: ProjectAuthorizer,
	) {}

	async execute(query: GetOperationAuthorshipQuery): Promise<OperationAuthorship> {
		await this.authorizer.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'activity.read',
		});

		const trail = new AuthorshipTrail({ method: query.method, path: query.path });
		for (let page = 1; !trail.complete; page += 1) {
			const { items, meta } = await this.auditEvents.listByProjectId(query.projectId, {
				page,
				pageSize,
			});
			for (const event of items) trail.read(event.toState());
			if (page >= meta.totalPages) break;
		}
		return trail.result;
	}
}
