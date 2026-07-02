import { ApiProperty } from '@nestjs/swagger';

import { ApiOperationResponseDto } from './api-operation-response.dto';

/**
 * Mutation response returned after create/update. The revision mirrors the ETag header for clients
 * that prefer reading JSON metadata over HTTP headers.
 */
export class ApiOperationWriteResponseDto {
	@ApiProperty({ example: 4 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-4"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiOperationResponseDto })
	readonly operation!: ApiOperationResponseDto;
}
