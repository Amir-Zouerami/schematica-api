import { ApiProperty } from '@nestjs/swagger';

import { ApiDocumentSummaryResponseDto } from './api-document-summary-response.dto';

/** Response DTO returned after a previous revision is restored into a new current revision. */
export class RestoreApiDocumentRevisionResponseDto {
	@ApiProperty({ type: ApiDocumentSummaryResponseDto })
	readonly document!: ApiDocumentSummaryResponseDto;

	@ApiProperty({ minimum: 1 })
	readonly restoredFromRevision!: number;
}
