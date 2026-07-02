import { ApiProperty } from '@nestjs/swagger';

import { ImportJobSummaryDto } from './import-job-summary.dto';

/** Import history response. */
export class ImportListResponseDto {
	@ApiProperty({ type: ImportJobSummaryDto, isArray: true })
	readonly imports!: readonly ImportJobSummaryDto[];
}
