import { ApiProperty } from '@nestjs/swagger';

import { ApiOperationCallbackResponseDto } from './api-operation-callback-response.dto';

/** Read response for one operation-level callback. */
export class ApiOperationCallbackReadResponseDto {
	@ApiProperty({ example: 11 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiOperationCallbackResponseDto })
	readonly callback!: ApiOperationCallbackResponseDto;
}
