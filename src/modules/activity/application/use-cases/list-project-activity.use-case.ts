import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { AuditEventRepository } from '@/modules/audit-log/application/types/audit-event-repository.interface';
import type { AuditEventState } from '@/modules/audit-log/domain/types/audit-event-state.interface';
import type { CommentThreadRepository } from '@/modules/comments/application/types/comment-thread-repository.interface';
import type { CommentThreadState } from '@/modules/comments/domain/types/comment-thread-state.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { AUDIT_EVENT_REPOSITORY } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { COMMENT_THREAD_REPOSITORY } from '@/modules/comments/application/tokens/comments.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { ListProjectActivityQuery } from '../types/list-project-activity.query';
import type { ListProjectActivityResult } from '../types/list-project-activity.result';
import type {
	ProjectActivityCommentContext,
	ProjectActivityItem,
} from '../types/project-activity-item.interface';

const commentExcerptLength = 240;

/**
 * Builds the frontend activity stream from append-only audit events. Comment context is enriched from
 * the discussion repository at read time so the audit log remains immutable while the UI still gets
 * enough target/resource detail for review sidebars and project dashboards.
 */
@Injectable()
export class ListProjectActivityUseCase implements UseCase<
	ListProjectActivityQuery,
	ListProjectActivityResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(AUDIT_EVENT_REPOSITORY)
		private readonly auditEvents: AuditEventRepository,
		@Inject(COMMENT_THREAD_REPOSITORY)
		private readonly commentThreads: CommentThreadRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
	) {}

	async execute(query: ListProjectActivityQuery): Promise<ListProjectActivityResult> {
		const project = await this.projects.findById(query.projectId);
		if (project === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');
		}

		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'activity.read',
		});

		const page = await this.auditEvents.listByProjectId(query.projectId, {
			page: query.page,
			pageSize: query.pageSize,
		});

		const items = await Promise.all(
			page.items.map(async (event) => this.toActivityItem(query.projectId, event.toState())),
		);

		return {
			items,
			meta: page.meta,
		};
	}

	private async toActivityItem(
		projectId: EntityId,
		state: AuditEventState,
	): Promise<ProjectActivityItem> {
		return {
			id: state.id,
			projectId,
			source: 'audit_event',
			action: state.action,
			actor: state.actor,
			subject: state.subject,
			summary: state.summary,
			metadata: state.metadata,
			occurredAt: state.occurredAt,
			...(await this.readCommentContext(state)),
		};
	}

	private async readCommentContext(
		state: AuditEventState,
	): Promise<{ readonly commentContext: ProjectActivityCommentContext } | Record<string, never>> {
		if (state.subject.type !== 'comment_thread' || state.subject.id === undefined) {
			return {};
		}

		const thread = await this.commentThreads.findById(state.subject.id);
		if (thread === null) {
			return {};
		}

		const threadState = thread.toState();
		return {
			commentContext: toCommentContext(threadState),
		};
	}
}

function toCommentContext(state: CommentThreadState): ProjectActivityCommentContext {
	return {
		threadId: state.id,
		bodyExcerpt: createCommentExcerpt(state.body),
		resolved: state.resolved,
		resource: state.resource,
	};
}

function createCommentExcerpt(body: string): string {
	if (body.length <= commentExcerptLength) return body;
	return `${body.slice(0, commentExcerptLength - 1)}…`;
}
