import { ApiProperty } from '@nestjs/swagger';

import { ApiDocumentRevisionResponseDto } from './api-document-revision-response.dto';

/** Full revision DTO including normalized OpenAPI JSON. */
export class ApiDocumentRevisionDetailResponseDto extends ApiDocumentRevisionResponseDto {
	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly document!: Readonly<Record<string, unknown>>;
}
