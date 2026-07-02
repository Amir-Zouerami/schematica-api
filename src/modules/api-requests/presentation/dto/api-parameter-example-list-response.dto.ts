import { ApiProperty } from '@nestjs/swagger';

import { ApiParameterExampleResponseDto } from './api-parameter-example-response.dto';

/** List response for parameter examples. */
export class ApiParameterExampleListResponseDto {
	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: [ApiParameterExampleResponseDto] })
	readonly examples!: readonly ApiParameterExampleResponseDto[];
}
