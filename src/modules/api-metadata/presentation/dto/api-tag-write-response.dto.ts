import { ApiProperty } from '@nestjs/swagger';

import { ApiTagMetadataDto } from './api-tag-metadata.dto';

/** Response for creating or replacing one document-level OpenAPI tag. */
export class ApiTagWriteResponseDto {
	@ApiProperty({ example: 3 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiTagMetadataDto })
	readonly tag!: ApiTagMetadataDto;
}
