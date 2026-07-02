import { ApiProperty } from '@nestjs/swagger';

import { ApiComponentExampleResponseDto } from './api-component-example-response.dto';

/** Mutation response for reusable component example upserts. */
export class ApiComponentExampleWriteResponseDto {
	@ApiProperty({ example: 8 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiComponentExampleResponseDto })
	readonly example!: ApiComponentExampleResponseDto;
}
