import type { AuditAction } from '@/modules/audit-log/domain/types/audit-action.type';
import type { AuditActorState } from '@/modules/audit-log/domain/types/audit-actor-state.interface';
import type { AuditSubjectState } from '@/modules/audit-log/domain/types/audit-subject-state.interface';
import type { CommentResourceState } from '@/modules/comments/domain/types/comment-resource-state.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export type ProjectActivitySource = 'audit_event';

export interface ProjectActivityCommentContext {
	readonly threadId: EntityId;
	readonly bodyExcerpt: string;
	readonly resolved: boolean;
	readonly resource: CommentResourceState;
}

/**
 * Activity items are a presentation-oriented application read model. They are backed by audit events
 * so the feed remains deterministic and append-only, while optional context can enrich comment events
 * without making audit storage own discussion-specific state.
 */
export interface ProjectActivityItem {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly source: ProjectActivitySource;
	readonly action: AuditAction;
	readonly actor: AuditActorState;
	readonly subject: AuditSubjectState;
	readonly summary: string;
	readonly metadata: Readonly<Record<string, unknown>>;
	readonly occurredAt: Date;
	readonly commentContext?: ProjectActivityCommentContext;
}
