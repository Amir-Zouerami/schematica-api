import { ApiProperty } from '@nestjs/swagger';

import { ApiComponentObjectResponseDto } from './api-component-object-response.dto';

/** List wrapper for reusable non-schema component objects. */
export class ApiComponentObjectListResponseDto {
	@ApiProperty({ type: [ApiComponentObjectResponseDto] })
	readonly components!: readonly ApiComponentObjectResponseDto[];

	@ApiProperty({ example: 7 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
