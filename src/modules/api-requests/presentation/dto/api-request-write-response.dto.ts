import { ApiProperty } from '@nestjs/swagger';

import { ApiRequestResponseDto } from './api-request-response.dto';

/** Write response for request-side operation metadata. */
export class ApiRequestWriteResponseDto {
	@ApiProperty({ type: ApiRequestResponseDto })
	readonly request!: ApiRequestResponseDto;

	@ApiProperty()
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
