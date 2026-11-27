import { Inject, Injectable } from '@nestjs/common';

import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { CreateProjectNotificationsUseCase } from '@/modules/notifications/application/use-cases/create-project-notifications.use-case';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { CommentThreadRepository } from '../types/comment-thread-repository.interface';
import type { CommentThreadResult } from '../types/comment-thread.result';
import type { ResolveCommentThreadCommand } from '../types/resolve-comment-thread.command';

import { toAuditActor } from '../support/audit-actor.mapper';
import { toCommentAuthor } from '../support/comment-author.mapper';
import {
	buildCommentResolutionNotification,
	toCommentThreadNotificationSubject,
} from '../support/comment-notification.mapper';
import { COMMENT_THREAD_REPOSITORY } from '../tokens/comments.tokens';

/** Toggles thread resolution without deleting the discussion history. */
@Injectable()
export class ResolveCommentThreadUseCase implements UseCase<
	ResolveCommentThreadCommand,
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
		private readonly createNotifications: CreateProjectNotificationsUseCase,
	) {}

	async execute(command: ResolveCommentThreadCommand): Promise<CommentThreadResult> {
		await this.authorize.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'comment.manage',
		});

		const current = await this.threads.findById(command.threadId);
		if (current === null || current.projectId !== command.projectId) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Comment thread was not found.');
		}

		const nextThread = command.resolved
			? current.resolve(toCommentAuthor(command.actor), this.clock.now())
			: current.reopen(this.clock.now());

		const nextThreadState = nextThread.toState();
		const notification = buildCommentResolutionNotification({
			actorName: command.actor.displayName,
			thread: nextThreadState,
			resolved: command.resolved,
		});

		await this.transactions.withTransaction(
			async () => {
				await this.threads.save(nextThread);
				await this.audit.execute({
					projectId: command.projectId,
					action: command.resolved ? 'comment.resolved' : 'comment.reopened',
					actor: toAuditActor(command.actor),
					subject: { type: 'comment_thread', id: nextThread.id },
					summary: command.resolved
						? 'Resolved comment thread.'
						: 'Reopened comment thread.',
					metadata: { resourceKey: nextThread.resourceKey },
				});
				await this.createNotifications.execute({
					projectId: command.projectId,
					actor: command.actor,
					kind: command.resolved ? 'comment.thread_resolved' : 'comment.thread_reopened',
					subject: toCommentThreadNotificationSubject(nextThreadState),
					title: notification.title,
					body: notification.body,
				});
			},
			{ label: 'comment_thread.resolve' },
		);

		return { thread: nextThread.toState() };
	}
}
