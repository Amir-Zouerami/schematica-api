import { ApiProperty } from '@nestjs/swagger';

/** Response for deleting one reusable OpenAPI security scheme. */
export class DeleteApiSecuritySchemeResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: boolean;

	@ApiProperty({ example: 3 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
