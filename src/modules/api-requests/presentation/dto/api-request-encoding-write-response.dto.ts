import { ApiProperty } from '@nestjs/swagger';

import { ApiRequestEncodingResponseDto } from './api-request-encoding-response.dto';

/** Mutation response for one requestBody encoding object. */
export class ApiRequestEncodingWriteResponseDto {
	@ApiProperty({ example: 13 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiRequestEncodingResponseDto })
	readonly encoding!: ApiRequestEncodingResponseDto;
}
