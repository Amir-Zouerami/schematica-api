import type { ListCommentThreadsQuery } from '@/modules/comments/application/types/list-comment-threads.query';
import type { CommentAuthorState } from '@/modules/comments/domain/types/comment-author-state.interface';
import type { CommentResourceState } from '@/modules/comments/domain/types/comment-resource-state.interface';
import type { CommentThreadState } from '@/modules/comments/domain/types/comment-thread-state.interface';
import type { CommentThreadWriteInput } from '@/modules/comments/domain/types/comment-thread-write.input';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { parseEntityId } from '@/shared/domain/entity-id';

import type { CommentAuthorResponseDto } from '../dto/comment-author-response.dto';
import type { CommentResourceResponseDto } from '../dto/comment-resource-response.dto';
import type { CommentThreadListResponseDto } from '../dto/comment-thread-list-response.dto';
import type { CommentThreadResponseDto } from '../dto/comment-thread-response.dto';
import type { CreateCommentThreadDto } from '../dto/create-comment-thread.dto';
import type { DeleteCommentThreadResponseDto } from '../dto/delete-comment-thread-response.dto';
import type { ListCommentThreadsQueryDto } from '../dto/list-comment-threads-query.dto';

export function toCommentThreadResponseDto(state: CommentThreadState): CommentThreadResponseDto {
	return {
		id: state.id,
		projectId: state.projectId,
		resource: toResourceResponseDto(state.resource),
		author: toAuthorResponseDto(state.author),
		body: state.body,
		resolved: state.resolved,
		resolvedBy: state.resolvedBy === null ? null : toAuthorResponseDto(state.resolvedBy),
		resolvedAt: state.resolvedAt === null ? null : state.resolvedAt.toISOString(),
		createdAt: state.createdAt.toISOString(),
		updatedAt: state.updatedAt.toISOString(),
	};
}

export function toCommentThreadListResponseDto(
	items: readonly CommentThreadState[],
): CommentThreadListResponseDto {
	return { items: items.map(toCommentThreadResponseDto) };
}

export function toDeleteCommentThreadResponseDto(deleted: boolean): DeleteCommentThreadResponseDto {
	return { deleted };
}

export function toCommentThreadInput(body: CreateCommentThreadDto): CommentThreadWriteInput {
	return {
		kind: body.kind,
		...(body.label === undefined ? {} : { label: body.label }),
		...(body.entityId === undefined ? {} : { entityId: toOptionalEntityId(body.entityId) }),
		...(body.path === undefined ? {} : { path: body.path }),
		...(body.method === undefined ? {} : { method: body.method }),
		...(body.statusCode === undefined ? {} : { statusCode: body.statusCode }),
		...(body.mediaType === undefined ? {} : { mediaType: body.mediaType }),
		...(body.name === undefined ? {} : { name: body.name }),
		body: body.body,
	};
}

export function toListCommentResource(
	query: ListCommentThreadsQueryDto,
): ListCommentThreadsQuery['resource'] {
	if (query.kind === undefined) return undefined;
	return {
		kind: query.kind,
		...(query.entityId === undefined ? {} : { entityId: parseEntityId(query.entityId) }),
		...(query.path === undefined ? {} : { path: query.path }),
		...(query.method === undefined ? {} : { method: query.method }),
		...(query.statusCode === undefined ? {} : { statusCode: query.statusCode }),
		...(query.mediaType === undefined ? {} : { mediaType: query.mediaType }),
		...(query.name === undefined ? {} : { name: query.name }),
	};
}

function toAuthorResponseDto(author: CommentAuthorState): CommentAuthorResponseDto {
	return {
		userId: author.userId,
		displayName: author.displayName,
		email: author.email,
	};
}

function toResourceResponseDto(resource: CommentResourceState): CommentResourceResponseDto {
	return { ...resource };
}

function toOptionalEntityId(value: string | null): EntityId | null {
	return value === null ? null : parseEntityId(value);
}
