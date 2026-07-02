import { ApiProperty } from '@nestjs/swagger';

import { ApiRequestEncodingResponseDto } from './api-request-encoding-response.dto';

/** List response for requestBody encoding objects. */
export class ApiRequestEncodingListResponseDto {
	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: [ApiRequestEncodingResponseDto] })
	readonly encodings!: readonly ApiRequestEncodingResponseDto[];
}
