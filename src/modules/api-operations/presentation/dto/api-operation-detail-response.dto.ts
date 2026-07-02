import { ApiProperty } from '@nestjs/swagger';

import { ApiOperationResponseDto } from './api-operation-response.dto';

/**
 * Single operation response. Revision is duplicated from the ETag header to make non-browser clients
 * and tests easier to write.
 */
export class ApiOperationDetailResponseDto {
	@ApiProperty({ example: 3 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-3"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiOperationResponseDto })
	readonly operation!: ApiOperationResponseDto;
}
