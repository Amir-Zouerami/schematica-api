import { ApiProperty } from '@nestjs/swagger';

import { StateBackupSummaryDto } from './state-backup-summary.dto';

/** List response for durable local state backup files. */
export class StateBackupListResponseDto {
	@ApiProperty({ type: [StateBackupSummaryDto] })
	readonly backups!: readonly StateBackupSummaryDto[];
}
