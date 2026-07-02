import { ApiProperty } from '@nestjs/swagger';

/** Delete response for named requestBody example deletion. */
export class DeleteApiRequestBodyExampleResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty({ example: 11 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
