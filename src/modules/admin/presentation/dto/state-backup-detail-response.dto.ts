import { ApiProperty } from '@nestjs/swagger';

import { StateBackupSummaryDto } from './state-backup-summary.dto';
import { StateSnapshotResponseDto } from './state-snapshot-response.dto';

/** Full durable backup detail with snapshot payload for operator download/copy. */
export class StateBackupDetailResponseDto {
	@ApiProperty({ type: StateBackupSummaryDto })
	readonly summary!: StateBackupSummaryDto;

	@ApiProperty({ type: StateSnapshotResponseDto })
	readonly snapshot!: StateSnapshotResponseDto;
}
