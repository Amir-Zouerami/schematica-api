import { ApiProperty } from '@nestjs/swagger';

import { ExportJobSummaryDto } from './export-job-summary.dto';

export class ExportListResponseDto {
	@ApiProperty({ type: [ExportJobSummaryDto] })
	readonly exports!: readonly ExportJobSummaryDto[];
}
