import { ApiProperty } from '@nestjs/swagger';

import { ApiServerMetadataDto } from './api-server-metadata.dto';

/** Root-level OpenAPI server read response. */
export class ApiServerReadResponseDto {
	@ApiProperty({ type: ApiServerMetadataDto })
	readonly server!: ApiServerMetadataDto;

	@ApiProperty({ example: 4 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
