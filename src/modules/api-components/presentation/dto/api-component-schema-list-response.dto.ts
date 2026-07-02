import { ApiProperty } from '@nestjs/swagger';

import { ApiComponentSchemaResponseDto } from './api-component-schema-response.dto';

/** List DTO for reusable component schemas. */
export class ApiComponentSchemaListResponseDto {
	@ApiProperty()
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: [ApiComponentSchemaResponseDto] })
	readonly schemas!: ApiComponentSchemaResponseDto[];
}
