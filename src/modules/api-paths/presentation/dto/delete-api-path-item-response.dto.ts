import { ApiProperty } from '@nestjs/swagger';

export class DeleteApiPathItemResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty()
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
