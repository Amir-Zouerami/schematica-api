import { ApiProperty } from '@nestjs/swagger';

import { ApiServerMetadataDto } from './api-server-metadata.dto';

/** Root-level OpenAPI servers list response. */
export class ApiServerListResponseDto {
	@ApiProperty({ type: [ApiServerMetadataDto] })
	readonly servers!: readonly ApiServerMetadataDto[];

	@ApiProperty({ example: 4 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
