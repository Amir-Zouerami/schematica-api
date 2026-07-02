import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { CommentAuthorResponseDto } from './comment-author-response.dto';
import { CommentResourceResponseDto } from './comment-resource-response.dto';

/** Project comment thread response. */
export class CommentThreadResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty({ type: CommentResourceResponseDto })
	readonly resource!: CommentResourceResponseDto;

	@ApiProperty({ type: CommentAuthorResponseDto })
	readonly author!: CommentAuthorResponseDto;

	@ApiProperty()
	readonly body!: string;

	@ApiProperty()
	readonly resolved!: boolean;

	@ApiPropertyOptional({ type: CommentAuthorResponseDto, nullable: true })
	readonly resolvedBy!: CommentAuthorResponseDto | null;

	@ApiPropertyOptional({ format: 'date-time', nullable: true })
	readonly resolvedAt!: string | null;

	@ApiProperty({ format: 'date-time' })
	readonly createdAt!: string;

	@ApiProperty({ format: 'date-time' })
	readonly updatedAt!: string;
}
