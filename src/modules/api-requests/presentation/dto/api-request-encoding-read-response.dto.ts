import { ApiProperty } from '@nestjs/swagger';

import { ApiRequestEncodingResponseDto } from './api-request-encoding-response.dto';

/** Read response for one requestBody encoding object. */
export class ApiRequestEncodingReadResponseDto {
	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiRequestEncodingResponseDto })
	readonly encoding!: ApiRequestEncodingResponseDto;
}
