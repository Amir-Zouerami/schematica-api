import { ApiProperty } from '@nestjs/swagger';

/** Response returned after deleting a parameter example. */
export class DeleteApiParameterExampleResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
