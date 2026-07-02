import { ApiProperty } from '@nestjs/swagger';

import { ApiRequestResponseDto } from './api-request-response.dto';

/** Read response for request-side operation metadata. */
export class ApiRequestReadResponseDto {
	@ApiProperty({ type: ApiRequestResponseDto })
	readonly request!: ApiRequestResponseDto;

	@ApiProperty()
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
