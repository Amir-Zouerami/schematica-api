import { ApiProperty } from '@nestjs/swagger';

/** Response after deleting one operation-level security requirement. */
export class DeleteApiOperationSecurityRequirementResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: true;

	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
