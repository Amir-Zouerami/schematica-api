import { ApiProperty } from '@nestjs/swagger';

import { CommentResourceResponseDto } from '@/modules/comments/presentation/dto/comment-resource-response.dto';

/** Comment-specific context attached to activity items generated from comment audit events. */
export class ProjectActivityCommentContextDto {
	@ApiProperty({ format: 'uuid' })
	readonly threadId!: string;

	@ApiProperty()
	readonly bodyExcerpt!: string;

	@ApiProperty()
	readonly resolved!: boolean;

	@ApiProperty({ type: CommentResourceResponseDto })
	readonly resource!: CommentResourceResponseDto;
}
