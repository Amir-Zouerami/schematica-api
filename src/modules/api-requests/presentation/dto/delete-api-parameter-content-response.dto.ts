import { ApiProperty } from '@nestjs/swagger';

/** Response returned after deleting a parameter content media type. */
export class DeleteApiParameterContentResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
