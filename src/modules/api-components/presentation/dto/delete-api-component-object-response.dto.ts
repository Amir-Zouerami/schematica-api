import { ApiProperty } from '@nestjs/swagger';

/** Delete response for one reusable non-schema component object. */
export class DeleteApiComponentObjectResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty({ example: 8 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
