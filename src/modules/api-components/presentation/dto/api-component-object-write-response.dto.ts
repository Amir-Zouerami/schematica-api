import { ApiProperty } from '@nestjs/swagger';

import { ApiComponentObjectResponseDto } from './api-component-object-response.dto';

/** Write response for one reusable non-schema component object. */
export class ApiComponentObjectWriteResponseDto {
	@ApiProperty({ type: ApiComponentObjectResponseDto })
	readonly component!: ApiComponentObjectResponseDto;

	@ApiProperty({ example: 8 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;
}
