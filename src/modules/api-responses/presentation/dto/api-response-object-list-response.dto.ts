import { ApiProperty } from '@nestjs/swagger';

import { ApiResponseObjectResponseDto } from './api-response-object-response.dto';

/** List response for response header or link objects. */
export class ApiResponseObjectListResponseDto {
	@ApiProperty({ example: 11 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiResponseObjectResponseDto, isArray: true })
	readonly objects!: readonly ApiResponseObjectResponseDto[];
}
