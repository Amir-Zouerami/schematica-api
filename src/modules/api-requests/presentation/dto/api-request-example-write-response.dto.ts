import { ApiProperty } from '@nestjs/swagger';

import { ApiRequestExampleResponseDto } from './api-request-example-response.dto';

/** Mutation response for named requestBody example upserts. */
export class ApiRequestExampleWriteResponseDto {
	@ApiProperty({ example: 10 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiRequestExampleResponseDto })
	readonly example!: ApiRequestExampleResponseDto;
}
