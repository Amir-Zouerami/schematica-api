import { ApiProperty } from '@nestjs/swagger';

/** Delete response for a request-side operation part. */
export class DeleteApiRequestPartResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty()
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
