import { ApiProperty } from '@nestjs/swagger';

import { CommentThreadResponseDto } from './comment-thread-response.dto';

/** List response for project comments. */
export class CommentThreadListResponseDto {
	@ApiProperty({ type: [CommentThreadResponseDto] })
	readonly items!: readonly CommentThreadResponseDto[];
}
