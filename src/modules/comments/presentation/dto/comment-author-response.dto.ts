import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Comment author snapshot response. */
export class CommentAuthorResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly userId!: string;

	@ApiProperty()
	readonly displayName!: string;

	@ApiPropertyOptional({ nullable: true })
	readonly email!: string | null;
}
