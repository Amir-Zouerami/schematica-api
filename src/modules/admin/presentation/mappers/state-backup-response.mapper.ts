import type {
	LocalStateBackupDetail,
	LocalStateBackupSummary,
} from '@/modules/admin/application/types/local-state-backup.interface';

import type { StateBackupDetailResponseDto } from '../dto/state-backup-detail-response.dto';
import type { StateBackupSummaryDto } from '../dto/state-backup-summary.dto';

export function toStateBackupSummaryDto(summary: LocalStateBackupSummary): StateBackupSummaryDto {
	return { ...summary };
}

export function toStateBackupDetailDto(
	detail: LocalStateBackupDetail,
): StateBackupDetailResponseDto {
	return {
		summary: toStateBackupSummaryDto(detail.summary),
		snapshot: detail.snapshot,
	};
}
