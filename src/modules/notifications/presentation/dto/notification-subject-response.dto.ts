import { ApiProperty } from '@nestjs/swagger';

import { CommentResourceResponseDto } from '@/modules/comments/presentation/dto/comment-resource-response.dto';

/** Notification target response for frontend deep links. */
export class NotificationSubjectResponseDto {
	@ApiProperty({ enum: ['comment_thread'] })
	readonly type!: 'comment_thread';

	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty({ type: CommentResourceResponseDto })
	readonly resource!: CommentResourceResponseDto;
}
