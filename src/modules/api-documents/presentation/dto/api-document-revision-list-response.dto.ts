import { ApiProperty } from '@nestjs/swagger';

import { ApiDocumentRevisionResponseDto } from './api-document-revision-response.dto';

/** Response DTO for active-document revision history. */
export class ApiDocumentRevisionListResponseDto {
	@ApiProperty({ type: [ApiDocumentRevisionResponseDto] })
	readonly revisions!: readonly ApiDocumentRevisionResponseDto[];
}
