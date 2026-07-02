import { ApiProperty } from '@nestjs/swagger';

import { ApiOperationCallbackResponseDto } from './api-operation-callback-response.dto';

/** Write response for one operation-level callback. */
export class ApiOperationCallbackWriteResponseDto {
	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiOperationCallbackResponseDto })
	readonly callback!: ApiOperationCallbackResponseDto;
}
