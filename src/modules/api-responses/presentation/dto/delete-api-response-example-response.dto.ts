import { ApiProperty } from '@nestjs/swagger';

/** Delete response for named response example deletion. */
export class DeleteApiResponseExampleResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty({ example: 11 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
