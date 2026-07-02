import { ApiProperty } from '@nestjs/swagger';

import { ApiResponseObjectResponseDto } from './api-response-object-response.dto';

/** Mutation response for response header or link object upserts. */
export class ApiResponseObjectWriteResponseDto {
	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiResponseObjectResponseDto })
	readonly object!: ApiResponseObjectResponseDto;
}
