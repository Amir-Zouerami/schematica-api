import { ApiProperty } from '@nestjs/swagger';

import { ApiParameterExampleResponseDto } from './api-parameter-example-response.dto';

/** Write response for one parameter example. */
export class ApiParameterExampleWriteResponseDto {
	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiParameterExampleResponseDto })
	readonly example!: ApiParameterExampleResponseDto;
}
