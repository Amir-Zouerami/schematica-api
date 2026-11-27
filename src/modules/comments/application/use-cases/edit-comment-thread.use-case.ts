import { Inject, Injectable } from '@nestjs/common';

import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { COMMENT_THREAD_REPOSITORY } from '@/modules/comments/application/tokens/comments.tokens';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { CommentThreadRepository } from '../types/comment-thread-repository.interface';
import type { CommentThreadResult } from '../types/comment-thread.result';
import type { EditCommentThreadCommand } from '../types/edit-comment-thread.command';

import { toAuditActor } from '../support/audit-actor.mapper';

/** Rewrites a note. Only its author may, so nobody's words are changed under their name. */
@Injectable()
export class EditCommentThreadUseCase implements UseCase<
	EditCommentThreadCommand,
	CommentThreadResult
> {
	constructor(
		private readonly authorize: AuthorizeProjectActionUseCase,
		@Inject(COMMENT_THREAD_REPOSITORY)
		private readonly threads: CommentThreadRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		private readonly audit: RecordAuditEventUseCase,
	) {}

	async execute(command: EditCommentThreadCommand): Promise<CommentThreadResult> {
		await this.authorize.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'comment.create',
		});

		return this.transactions.withTransaction(
			async () => {
				const current = await this.threads.findById(command.threadId);
				if (current === null || current.projectId !== command.projectId) {
					throw new ApplicationError(
						'RESOURCE_NOT_FOUND',
						'Comment thread was not found.',
					);
				}
				if (current.authorUserId !== command.actor.userId) {
					throw new ApplicationError('FORBIDDEN', 'Only the author can edit a note.');
				}

				const next = current.edit(command.body, this.clock.now());
				await this.threads.save(next);
				await this.audit.execute({
					projectId: command.projectId,
					action: 'comment.edited',
					actor: toAuditActor(command.actor),
					subject: { type: 'comment_thread', id: next.id },
					summary: 'Edited a comment.',
					metadata: { resourceKey: next.resourceKey },
				});

				return { thread: next.toState() };
			},
			{ label: 'comment_thread.edit' },
		);
	}
}
