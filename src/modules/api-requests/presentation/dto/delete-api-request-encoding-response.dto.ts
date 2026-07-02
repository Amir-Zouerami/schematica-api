import { ApiProperty } from '@nestjs/swagger';

/** Delete response for requestBody encoding object deletion. */
export class DeleteApiRequestEncodingResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty({ example: 14 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
