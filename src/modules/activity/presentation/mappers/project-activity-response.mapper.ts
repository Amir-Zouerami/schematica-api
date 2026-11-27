import type { ListProjectActivityResult } from '@/modules/activity/application/types/list-project-activity.result';
import type {
	ProjectActivityCommentContext,
	ProjectActivityItem,
} from '@/modules/activity/application/types/project-activity-item.interface';

import type { ProjectActivityCommentContextDto } from '../dto/project-activity-comment-context.dto';
import type { ProjectActivityItemResponseDto } from '../dto/project-activity-item-response.dto';
import type { ProjectActivityListResponseDto } from '../dto/project-activity-list-response.dto';

export function toProjectActivityListResponseDto(
	result: ListProjectActivityResult,
): ProjectActivityListResponseDto {
	return {
		items: result.items.map(toProjectActivityItemResponseDto),
		meta: result.meta,
	};
}

function toProjectActivityItemResponseDto(
	item: ProjectActivityItem,
): ProjectActivityItemResponseDto {
	return {
		id: item.id,
		projectId: item.projectId,
		source: item.source,
		action: item.action,
		actor: {
			type: item.actor.type,
			...(item.actor.id === undefined ? {} : { id: item.actor.id }),
			...(item.actor.displayName === undefined
				? {}
				: { displayName: item.actor.displayName }),
		},
		subject: {
			type: item.subject.type,
			...(item.subject.id === undefined ? {} : { id: item.subject.id }),
		},
		summary: item.summary,
		metadata: item.metadata,
		occurredAt: item.occurredAt.toISOString(),
		...(item.commentContext === undefined
			? {}
			: { commentContext: toCommentContextDto(item.commentContext) }),
	};
}

function toCommentContextDto(
	context: ProjectActivityCommentContext,
): ProjectActivityCommentContextDto {
	return {
		threadId: context.threadId,
		bodyExcerpt: context.bodyExcerpt,
		resolved: context.resolved,
		resource: {
			kind: context.resource.kind,
			key: context.resource.key,
			label: context.resource.label,
			entityId: context.resource.entityId,
			path: context.resource.path,
			method: context.resource.method,
			statusCode: context.resource.statusCode,
			mediaType: context.resource.mediaType,
			name: context.resource.name,
		},
	};
}
