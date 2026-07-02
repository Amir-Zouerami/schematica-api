import { ApiProperty } from '@nestjs/swagger';

import { ApiResponseExampleResponseDto } from './api-response-example-response.dto';

/** Mutation response for named response example upserts. */
export class ApiResponseExampleWriteResponseDto {
	@ApiProperty({ example: 10 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiResponseExampleResponseDto })
	readonly example!: ApiResponseExampleResponseDto;
}
