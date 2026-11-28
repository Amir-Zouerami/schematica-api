import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { describeCommentResource } from '@/modules/comments/domain/describe-comment-resource';
import { ApplicationError } from '@/shared/application/application-error';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { CommentThreadRepository } from '../types/comment-thread-repository.interface';
import type { DeleteCommentThreadResult } from '../types/comment-thread.result';
import type { DeleteCommentThreadCommand } from '../types/delete-comment-thread.command';

import { COMMENT_THREAD_REPOSITORY } from '../tokens/comments.tokens';

/** Deletes a comment thread for moderation or cleanup while preserving an audit trail. */
@Injectable()
export class DeleteCommentThreadUseCase implements UseCase<
	DeleteCommentThreadCommand,
	DeleteCommentThreadResult
> {
	constructor(
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorize: ProjectAuthorizer,
		@Inject(COMMENT_THREAD_REPOSITORY)
		private readonly threads: CommentThreadRepository,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
	) {}

	async execute(command: DeleteCommentThreadCommand): Promise<DeleteCommentThreadResult> {
		await this.authorize.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'comment.create',
		});

		await this.transactions.withTransaction(
			async () => {
				const current = await this.threads.findById(command.threadId);
				if (current === null || current.projectId !== command.projectId) {
					throw new ApplicationError(
						'RESOURCE_NOT_FOUND',
						'Comment thread was not found.',
					);
				}
				// Anyone may remove what they wrote; removing someone else's is moderation.
				if (current.authorUserId !== command.actor.userId) {
					await this.authorize.execute({
						projectId: command.projectId,
						actorUserId: command.actor.userId,
						permission: 'comment.manage',
					});
				}

				await this.threads.delete(command.threadId);
				await this.audit.execute({
					projectId: command.projectId,
					action: 'comment.deleted',
					actor: toAuditActor(command.actor),
					subject: { type: 'comment_thread', id: command.threadId },
					summary: `Deleted a note on ${describeCommentResource(current.toState().resource)}.`,
					metadata: { resourceKey: current.resourceKey },
				});
			},
			{ label: 'comment_thread.delete' },
		);

		return { deleted: true };
	}
}
