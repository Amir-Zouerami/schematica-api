import { Module } from '@nestjs/common';

import { OPERATION_COMMENT_RETARGETER } from '@/modules/comments/application/tokens/comments.tokens';

import { RetargetOperationCommentsUseCase } from './application/use-cases/retarget-operation-comments.use-case';
import { CommentsPersistenceModule } from './comments-persistence.module';

/** Lets editors that move operations keep discussions attached, without importing the routes. */
@Module({
	imports: [CommentsPersistenceModule],
	providers: [
		{ provide: OPERATION_COMMENT_RETARGETER, useExisting: RetargetOperationCommentsUseCase },
		RetargetOperationCommentsUseCase,
	],
	exports: [OPERATION_COMMENT_RETARGETER],
})
export class CommentsRetargetingModule {}
