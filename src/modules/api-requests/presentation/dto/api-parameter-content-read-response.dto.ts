import { ApiProperty } from '@nestjs/swagger';

import { ApiParameterContentResponseDto } from './api-parameter-content-response.dto';

/** Read response for one parameter content media type. */
export class ApiParameterContentReadResponseDto {
	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiParameterContentResponseDto })
	readonly content!: ApiParameterContentResponseDto;
}
