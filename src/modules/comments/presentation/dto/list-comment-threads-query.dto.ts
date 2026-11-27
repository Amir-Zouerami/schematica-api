import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import {
	type CommentResourceKind,
	commentResourceKinds,
} from '@/modules/comments/domain/types/comment-resource-kind.type';

const booleanQueryValues = ['true', 'false'] as const;
type BooleanQueryValue = (typeof booleanQueryValues)[number];

/** Query DTO for project comments. */
export class ListCommentThreadsQueryDto {
	@ApiPropertyOptional({ enum: booleanQueryValues, default: 'false' })
	@IsOptional()
	@IsIn(booleanQueryValues)
	readonly includeResolved: BooleanQueryValue = 'false';

	@ApiPropertyOptional({ enum: commentResourceKinds })
	@IsOptional()
	@IsIn(commentResourceKinds)
	readonly kind?: CommentResourceKind;

	@ApiPropertyOptional({ format: 'uuid' })
	@IsOptional()
	@IsUUID('4')
	readonly entityId?: string;

	@ApiPropertyOptional()
	@IsOptional()
	@IsString()
	@MaxLength(500)
	readonly path?: string;

	@ApiPropertyOptional()
	@IsOptional()
	@IsString()
	@MaxLength(16)
	readonly method?: string;

	@ApiPropertyOptional()
	@IsOptional()
	@IsString()
	@MaxLength(20)
	readonly statusCode?: string;

	@ApiPropertyOptional()
	@IsOptional()
	@IsString()
	@MaxLength(120)
	readonly mediaType?: string;

	@ApiPropertyOptional()
	@IsOptional()
	@IsString()
	@MaxLength(200)
	readonly name?: string;
}
