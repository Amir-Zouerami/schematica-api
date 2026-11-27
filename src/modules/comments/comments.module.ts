import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { CreateCommentThreadUseCase } from './application/use-cases/create-comment-thread.use-case';
import { DeleteCommentThreadUseCase } from './application/use-cases/delete-comment-thread.use-case';
import { EditCommentThreadUseCase } from './application/use-cases/edit-comment-thread.use-case';
import { ListCommentThreadsUseCase } from './application/use-cases/list-comment-threads.use-case';
import { ResolveCommentThreadUseCase } from './application/use-cases/resolve-comment-thread.use-case';
import { CommentsPersistenceModule } from './comments-persistence.module';
import { CommentsController } from './presentation/comments.controller';

/** Project comments module for lightweight review/discussion on OpenAPI resources. */
@Module({
	imports: [
		ClockModule,
		IdentityModule,
		AccessControlModule,
		AuditLogModule,
		NotificationsModule,
		CommentsPersistenceModule,
	],
	controllers: [CommentsController],
	providers: [
		ListCommentThreadsUseCase,
		CreateCommentThreadUseCase,
		ResolveCommentThreadUseCase,
		DeleteCommentThreadUseCase,
		EditCommentThreadUseCase,
	],
	exports: [],
})
export class CommentsModule {}
