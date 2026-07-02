import { ApiProperty } from '@nestjs/swagger';

import { ApiComponentSchemaResponseDto } from './api-component-schema-response.dto';

/** Single component schema read response. */
export class ApiComponentSchemaReadResponseDto {
	@ApiProperty()
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiComponentSchemaResponseDto })
	readonly schema!: ApiComponentSchemaResponseDto;
}
