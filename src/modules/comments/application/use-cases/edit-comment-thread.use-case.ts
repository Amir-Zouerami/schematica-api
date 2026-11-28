import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { ProjectNotifier } from '@/modules/notifications/application/types/project-notifier.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { COMMENT_THREAD_REPOSITORY } from '@/modules/comments/application/tokens/comments.tokens';
import { describeCommentResource } from '@/modules/comments/domain/describe-comment-resource';
import { PROJECT_NOTIFIER } from '@/modules/notifications/application/tokens/notifications.tokens';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { CommentThreadRepository } from '../types/comment-thread-repository.interface';
import type { CommentThreadResult } from '../types/comment-thread.result';
import type { EditCommentThreadCommand } from '../types/edit-comment-thread.command';

import { toCommentThreadNotificationSubject } from '../support/comment-notification.mapper';

/** Rewrites a note. Only its author may, so nobody's words are changed under their name. */
@Injectable()
export class EditCommentThreadUseCase implements UseCase<
	EditCommentThreadCommand,
	CommentThreadResult
> {
	constructor(
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorize: ProjectAuthorizer,
		@Inject(COMMENT_THREAD_REPOSITORY)
		private readonly threads: CommentThreadRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
		@Inject(PROJECT_NOTIFIER)
		private readonly notifier: ProjectNotifier,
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
				const state = next.toState();
				await this.notifier.execute({
					projectId: command.projectId,
					actor: command.actor,
					kind: 'comment.thread_created',
					subject: toCommentThreadNotificationSubject(state),
					title: 'A note was edited',
					body: `${command.actor.displayName}: ${state.body.slice(0, 160)}`,
					mentions: { text: state.body, previousText: current.toState().body },
					mentionsOnly: true,
				});
				await this.audit.execute({
					projectId: command.projectId,
					action: 'comment.edited',
					actor: toAuditActor(command.actor),
					subject: { type: 'comment_thread', id: next.id },
					summary: `Edited a note on ${describeCommentResource(state.resource)}.`,
					metadata: { resourceKey: next.resourceKey },
				});

				return { thread: next.toState() };
			},
			{ label: 'comment_thread.edit' },
		);
	}
}
