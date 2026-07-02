import { ApiProperty } from '@nestjs/swagger';

import { ApiOperationServerResponseDto } from './api-operation-server-response.dto';

/** Operation-level server write response. */
export class ApiOperationServerWriteResponseDto {
	@ApiProperty({ type: ApiOperationServerResponseDto })
	readonly server!: ApiOperationServerResponseDto;

	@ApiProperty({ example: 5 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
