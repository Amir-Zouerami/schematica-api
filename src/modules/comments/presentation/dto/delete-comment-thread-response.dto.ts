import { ApiProperty } from '@nestjs/swagger';

/** Comment deletion response. */
export class DeleteCommentThreadResponseDto {
	@ApiProperty()
	readonly deleted!: boolean;
}
