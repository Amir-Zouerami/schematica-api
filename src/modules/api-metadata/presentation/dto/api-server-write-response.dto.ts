import { ApiProperty } from '@nestjs/swagger';

import { ApiServerMetadataDto } from './api-server-metadata.dto';

/** Root-level OpenAPI server write response. */
export class ApiServerWriteResponseDto {
	@ApiProperty({ type: ApiServerMetadataDto })
	readonly server!: ApiServerMetadataDto;

	@ApiProperty({ example: 5 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
