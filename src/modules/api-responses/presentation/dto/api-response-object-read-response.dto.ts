import { ApiProperty } from '@nestjs/swagger';

import { ApiResponseObjectResponseDto } from './api-response-object-response.dto';

/** Read response for one response header or link object. */
export class ApiResponseObjectReadResponseDto {
	@ApiProperty({ example: 11 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiResponseObjectResponseDto })
	readonly object!: ApiResponseObjectResponseDto;
}
