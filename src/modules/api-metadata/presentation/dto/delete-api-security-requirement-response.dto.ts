import { ApiProperty } from '@nestjs/swagger';

/** Response after deleting one root-level OpenAPI security requirement. */
export class DeleteApiSecurityRequirementResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
