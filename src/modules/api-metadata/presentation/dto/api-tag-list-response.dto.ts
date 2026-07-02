import { ApiProperty } from '@nestjs/swagger';

import { ApiTagMetadataDto } from './api-tag-metadata.dto';

/** Response for listing document-level OpenAPI tags. */
export class ApiTagListResponseDto {
	@ApiProperty({ example: 3 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: [ApiTagMetadataDto] })
	readonly tags!: readonly ApiTagMetadataDto[];
}
