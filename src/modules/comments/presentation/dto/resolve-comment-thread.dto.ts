import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

/** Resolution toggle payload for a comment thread. */
export class ResolveCommentThreadDto {
	@ApiProperty()
	@IsBoolean()
	readonly resolved!: boolean;
}
