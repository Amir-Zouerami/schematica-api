import { Inject, Injectable } from '@nestjs/common';

import type { OperationCommentRetargeter } from '@/modules/comments/application/types/operation-comment-retargeter.interface';
import type { RetargetOperationCommentsCommand } from '@/modules/comments/application/types/retarget-operation-comments.command';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { COMMENT_THREAD_REPOSITORY } from '@/modules/comments/application/tokens/comments.tokens';

import type { CommentThreadRepository } from '../types/comment-thread-repository.interface';

/**
 * Carries the discussion of an operation along when its path or method changes. Call it inside the
 * transaction that moves the operation.
 */
@Injectable()
export class RetargetOperationCommentsUseCase
	implements OperationCommentRetargeter, UseCase<RetargetOperationCommentsCommand, void>
{
	constructor(
		@Inject(COMMENT_THREAD_REPOSITORY)
		private readonly threads: CommentThreadRepository,
	) {}

	async execute({ projectId, from, to }: RetargetOperationCommentsCommand): Promise<void> {
		const method = from.method.toUpperCase();
		const threads = await this.threads.listByProject({ projectId, includeResolved: true });
		for (const thread of threads) {
			const { resource } = thread.toState();
			if (resource.path !== from.path || resource.method !== method) continue;
			await this.threads.save(thread.retarget(to));
		}
	}
}
