import { Module } from '@nestjs/common';

import { RetargetOperationCommentsUseCase } from './application/use-cases/retarget-operation-comments.use-case';
import { CommentsPersistenceModule } from './comments-persistence.module';

/** Lets editors that move operations keep discussions attached, without importing the routes. */
@Module({
	imports: [CommentsPersistenceModule],
	providers: [RetargetOperationCommentsUseCase],
	exports: [RetargetOperationCommentsUseCase],
})
export class CommentsRetargetingModule {}
