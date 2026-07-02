import { ApiProperty } from '@nestjs/swagger';

/**
 * Operation deletion response keeps the API explicit even though the important concurrency token is
 * also returned as an ETag header.
 */
export class DeleteApiOperationResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty({ example: 5 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-5"' })
	readonly etag!: string;
}
