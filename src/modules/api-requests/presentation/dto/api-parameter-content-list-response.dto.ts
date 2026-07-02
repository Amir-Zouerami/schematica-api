import { ApiProperty } from '@nestjs/swagger';

import { ApiParameterContentResponseDto } from './api-parameter-content-response.dto';

/** List response for parameter content media types. */
export class ApiParameterContentListResponseDto {
	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: [ApiParameterContentResponseDto] })
	readonly content!: readonly ApiParameterContentResponseDto[];
}
