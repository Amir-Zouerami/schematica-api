import { ApiProperty } from '@nestjs/swagger';

/** Delete response for component schemas. */
export class DeleteApiComponentSchemaResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty()
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
