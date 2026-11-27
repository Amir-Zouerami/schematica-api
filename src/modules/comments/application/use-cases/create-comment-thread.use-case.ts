import { Inject, Injectable } from '@nestjs/common';

import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { CommentThread } from '@/modules/comments/domain/comment-thread.entity';
import { CreateProjectNotificationsUseCase } from '@/modules/notifications/application/use-cases/create-project-notifications.use-case';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { CommentThreadRepository } from '../types/comment-thread-repository.interface';
import type { CommentThreadResult } from '../types/comment-thread.result';
import type { CreateCommentThreadCommand } from '../types/create-comment-thread.command';

import { toAuditActor } from '../support/audit-actor.mapper';
import { toCommentAuthor } from '../support/comment-author.mapper';
import {
	buildCommentCreatedNotification,
	toCommentThreadNotificationSubject,
} from '../support/comment-notification.mapper';
import { COMMENT_THREAD_REPOSITORY } from '../tokens/comments.tokens';

/**
 * Creates a discussion thread on a stable project resource key. The write is transactional with its
 * audit event so comment timelines do not show phantom entries after interrupted local writes.
 */
@Injectable()
export class CreateCommentThreadUseCase implements UseCase<
	CreateCommentThreadCommand,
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

	async execute(command: CreateCommentThreadCommand): Promise<CommentThreadResult> {
		await this.authorize.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'comment.create',
		});

		const now = this.clock.now();
		const thread = CommentThread.create({
			projectId: command.projectId,
			author: toCommentAuthor(command.actor),
			thread: command,
			now,
		});

		const threadState = thread.toState();
		const notification = buildCommentCreatedNotification({
			actorName: command.actor.displayName,
			thread: threadState,
		});

		await this.transactions.withTransaction(
			async () => {
				await this.threads.save(thread);
				await this.audit.execute({
					projectId: command.projectId,
					action: 'comment.created',
					actor: toAuditActor(command.actor),
					subject: { type: 'comment_thread', id: thread.id },
					summary: `Created comment thread on ${thread.toState().resource.kind}.`,
					metadata: { resourceKey: thread.resourceKey },
				});
				await this.createNotifications.execute({
					projectId: command.projectId,
					actor: command.actor,
					kind: 'comment.thread_created',
					subject: toCommentThreadNotificationSubject(threadState),
					title: notification.title,
					body: notification.body,
				});
			},
			{ label: 'comment_thread.create' },
		);

		return { thread: thread.toState() };
	}
}
