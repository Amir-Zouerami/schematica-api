import { ApiProperty } from '@nestjs/swagger';

import { ApiComponentExampleResponseDto } from './api-component-example-response.dto';

/** Response DTO for reusable component example list. */
export class ApiComponentExampleListResponseDto {
	@ApiProperty({ example: 7 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: [ApiComponentExampleResponseDto] })
	readonly examples!: readonly ApiComponentExampleResponseDto[];
}
