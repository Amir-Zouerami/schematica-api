import { ApiProperty } from '@nestjs/swagger';

import { ApiOperationServerResponseDto } from './api-operation-server-response.dto';

/** Operation-level server read response. */
export class ApiOperationServerReadResponseDto {
	@ApiProperty({ type: ApiOperationServerResponseDto })
	readonly server!: ApiOperationServerResponseDto;

	@ApiProperty({ example: 4 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
