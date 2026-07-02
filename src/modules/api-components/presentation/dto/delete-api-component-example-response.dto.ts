import { ApiProperty } from '@nestjs/swagger';

/** Delete response for reusable component example deletion. */
export class DeleteApiComponentExampleResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty({ example: 9 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
