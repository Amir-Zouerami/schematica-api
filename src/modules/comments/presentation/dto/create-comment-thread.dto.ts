import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

import {
	commentResourceKinds,
	type CommentResourceKind,
} from '@/modules/comments/domain/types/comment-resource-kind.type';

/** Create payload for a project comment thread. */
export class CreateCommentThreadDto {
	@ApiProperty({ enum: commentResourceKinds })
	@IsIn(commentResourceKinds)
	readonly kind!: CommentResourceKind;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(200)
	readonly label?: string | null;

	@ApiPropertyOptional({ format: 'uuid', nullable: true })
	@IsOptional()
	@IsUUID('4')
	readonly entityId?: string | null;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(500)
	readonly path?: string | null;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(16)
	readonly method?: string | null;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(20)
	readonly statusCode?: string | null;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(120)
	readonly mediaType?: string | null;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(200)
	readonly name?: string | null;

	@ApiProperty({ minLength: 1, maxLength: 5000 })
	@IsString()
	@MinLength(1)
	@MaxLength(5000)
	readonly body!: string;
}
