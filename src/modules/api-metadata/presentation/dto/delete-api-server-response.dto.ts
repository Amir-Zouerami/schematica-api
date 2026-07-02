import { ApiProperty } from '@nestjs/swagger';

/** Response emitted after deleting one root-level OpenAPI server. */
export class DeleteApiServerResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty({ example: 6 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
