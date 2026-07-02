import { ApiProperty } from '@nestjs/swagger';

import { ApiOperationCallbackResponseDto } from './api-operation-callback-response.dto';

/** List response for operation-level callbacks. */
export class ApiOperationCallbackListResponseDto {
	@ApiProperty({ example: 11 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiOperationCallbackResponseDto, isArray: true })
	readonly callbacks!: readonly ApiOperationCallbackResponseDto[];
}
