import { ApiProperty } from '@nestjs/swagger';

import { ApiOperationResponseDto } from './api-operation-response.dto';

/**
 * Operation list response includes the document revision so clients can use it as the next If-Match
 * value for operation-level mutations.
 */
export class ApiOperationListResponseDto {
	@ApiProperty({ example: 3 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-3"' })
	readonly etag!: string;

	@ApiProperty({ type: [ApiOperationResponseDto] })
	readonly operations!: ApiOperationResponseDto[];
}
