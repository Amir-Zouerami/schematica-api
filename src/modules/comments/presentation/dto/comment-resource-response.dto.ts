import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
	type CommentResourceKind,
	commentResourceKinds,
} from '@/modules/comments/domain/types/comment-resource-kind.type';

/** Comment target response. */
export class CommentResourceResponseDto {
	@ApiProperty({ enum: commentResourceKinds })
	readonly kind!: CommentResourceKind;

	@ApiProperty()
	readonly key!: string;

	@ApiPropertyOptional({ nullable: true })
	readonly label!: string | null;

	@ApiPropertyOptional({ format: 'uuid', nullable: true })
	readonly entityId!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly path!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly method!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly statusCode!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly mediaType!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly name!: string | null;
}
