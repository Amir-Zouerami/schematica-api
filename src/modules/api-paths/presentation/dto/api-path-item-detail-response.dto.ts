import { ApiProperty } from '@nestjs/swagger';

import { ApiPathItemResponseDto } from './api-path-item-response.dto';

export class ApiPathItemDetailResponseDto {
	@ApiProperty()
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiPathItemResponseDto })
	readonly pathItem!: ApiPathItemResponseDto;
}
