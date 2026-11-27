import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { CommentResource } from '@/modules/comments/domain/comment-resource';

import type { CommentThreadRepository } from '../types/comment-thread-repository.interface';
import type { CommentThreadListResult } from '../types/comment-thread.result';
import type { ListCommentThreadsQuery } from '../types/list-comment-threads.query';

import { COMMENT_THREAD_REPOSITORY } from '../tokens/comments.tokens';

/** Reads project discussion threads, optionally narrowed to one OpenAPI/editor resource. */
@Injectable()
export class ListCommentThreadsUseCase implements UseCase<
	ListCommentThreadsQuery,
	CommentThreadListResult
> {
	constructor(
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorize: ProjectAuthorizer,
		@Inject(COMMENT_THREAD_REPOSITORY)
		private readonly threads: CommentThreadRepository,
	) {}

	async execute(query: ListCommentThreadsQuery): Promise<CommentThreadListResult> {
		await this.authorize.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'comment.read',
		});

		const resourceKey =
			query.resource === undefined ? undefined : CommentResource.create(query.resource).key;
		const items = await this.threads.listByProject({
			projectId: query.projectId,
			includeResolved: query.includeResolved,
			...(resourceKey === undefined ? {} : { resourceKey }),
		});

		return { items: items.map((thread) => thread.toState()) };
	}
}
