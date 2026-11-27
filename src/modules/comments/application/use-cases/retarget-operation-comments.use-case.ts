import { Inject, Injectable } from '@nestjs/common';

import type { UseCase } from '@/shared/application/types/use-case.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { COMMENT_THREAD_REPOSITORY } from '@/modules/comments/application/tokens/comments.tokens';

import type { CommentThreadRepository } from '../types/comment-thread-repository.interface';

export interface RetargetOperationCommentsCommand {
	readonly projectId: EntityId;
	readonly from: { readonly path: string; readonly method: string };
	readonly to: { readonly path: string; readonly method: string };
}

/**
 * Carries the discussion of an operation along when its path or method changes. Call it inside the
 * transaction that moves the operation.
 */
@Injectable()
export class RetargetOperationCommentsUseCase implements UseCase<
	RetargetOperationCommentsCommand,
	void
> {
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
