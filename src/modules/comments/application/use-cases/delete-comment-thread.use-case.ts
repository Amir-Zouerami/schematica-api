import { Inject, Injectable } from '@nestjs/common';

import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { ApplicationError } from '@/shared/application/application-error';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { CommentThreadRepository } from '../types/comment-thread-repository.interface';
import type { DeleteCommentThreadResult } from '../types/comment-thread.result';
import type { DeleteCommentThreadCommand } from '../types/delete-comment-thread.command';

import { toAuditActor } from '../support/audit-actor.mapper';
import { COMMENT_THREAD_REPOSITORY } from '../tokens/comments.tokens';

/** Deletes a comment thread for moderation or cleanup while preserving an audit trail. */
@Injectable()
export class DeleteCommentThreadUseCase implements UseCase<
	DeleteCommentThreadCommand,
	DeleteCommentThreadResult
> {
	constructor(
		private readonly authorize: AuthorizeProjectActionUseCase,
		@Inject(COMMENT_THREAD_REPOSITORY)
		private readonly threads: CommentThreadRepository,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		private readonly audit: RecordAuditEventUseCase,
	) {}

	async execute(command: DeleteCommentThreadCommand): Promise<DeleteCommentThreadResult> {
		await this.authorize.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'comment.create',
		});

		const current = await this.threads.findById(command.threadId);
		if (current === null || current.projectId !== command.projectId) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Comment thread was not found.');
		}
		// Anyone may remove what they wrote; removing someone else's is moderation.
		if (current.authorUserId !== command.actor.userId) {
			await this.authorize.execute({
				projectId: command.projectId,
				actorUserId: command.actor.userId,
				permission: 'comment.manage',
			});
		}

		await this.transactions.withTransaction(
			async () => {
				await this.threads.delete(command.threadId);
				await this.audit.execute({
					projectId: command.projectId,
					action: 'comment.deleted',
					actor: toAuditActor(command.actor),
					subject: { type: 'comment_thread', id: command.threadId },
					summary: 'Deleted comment thread.',
					metadata: { resourceKey: current.resourceKey },
				});
			},
			{ label: 'comment_thread.delete' },
		);

		return { deleted: true };
	}
}
