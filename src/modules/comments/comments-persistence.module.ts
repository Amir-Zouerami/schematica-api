import { Module } from '@nestjs/common';

import { COMMENT_THREAD_REPOSITORY } from './application/tokens/comments.tokens';
import { SqlCommentThreadRepository } from './infrastructure/repositories/sql-comment-thread.repository';

/** Comment-thread repository binding that can be reused by cleanup and activity modules without route cycles. */
@Module({
	providers: [
		{
			provide: COMMENT_THREAD_REPOSITORY,
			useClass: SqlCommentThreadRepository,
		},
	],
	exports: [COMMENT_THREAD_REPOSITORY],
})
export class CommentsPersistenceModule {}
