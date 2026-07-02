import { ApiProperty } from '@nestjs/swagger';

/** Delete response for one operation-level callback. */
export class DeleteApiOperationCallbackResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
