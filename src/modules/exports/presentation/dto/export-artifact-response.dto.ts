import { ApiProperty } from '@nestjs/swagger';

import { ExportApiDocumentResponseDto } from './export-api-document-response.dto';
import { ExportJobSummaryDto } from './export-job-summary.dto';

export class ExportArtifactResponseDto extends ExportApiDocumentResponseDto {
	@ApiProperty({ type: ExportJobSummaryDto })
	readonly job!: ExportJobSummaryDto;
}
