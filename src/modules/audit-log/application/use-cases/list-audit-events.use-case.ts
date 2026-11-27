import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { AuditEventRepository } from '../types/audit-event-repository.interface';
import type { ListAuditEventsQuery } from '../types/list-audit-events.query';
import type { ListAuditEventsResult } from '../types/list-audit-events.result';

import { AUDIT_EVENT_REPOSITORY } from '../tokens/audit-log.tokens';

/**
 * Lists project audit history after project existence and membership authorization. Audit logs reveal
 * user actions and operational timing, so read access must use the same project permission model as
 * document reads instead of relying on controller-level route protection only.
 */
@Injectable()
export class ListAuditEventsUseCase implements UseCase<
	ListAuditEventsQuery,
	ListAuditEventsResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(AUDIT_EVENT_REPOSITORY)
		private readonly auditEvents: AuditEventRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
	) {}

	async execute(query: ListAuditEventsQuery): Promise<ListAuditEventsResult> {
		const project = await this.projects.findById(query.projectId);
		if (project === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');
		}

		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'audit.read',
		});

		return this.auditEvents.listByProjectId(query.projectId, {
			page: query.page,
			pageSize: query.pageSize,
		});
	}
}
