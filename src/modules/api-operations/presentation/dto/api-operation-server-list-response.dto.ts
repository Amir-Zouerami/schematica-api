import { ApiProperty } from '@nestjs/swagger';

import { ApiOperationServerResponseDto } from './api-operation-server-response.dto';

/** Operation-level servers list response. */
export class ApiOperationServerListResponseDto {
	@ApiProperty({ type: [ApiOperationServerResponseDto] })
	readonly servers!: readonly ApiOperationServerResponseDto[];

	@ApiProperty({ example: 4 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
