import type { ExportedArtifactState } from '@/modules/exports/domain/types/exported-artifact-state.interface';

import type { ExportJobSummary } from './export-job-summary.interface';

export interface ExportArtifactDownloadResult {
	readonly job: ExportJobSummary;
	readonly artifact: ExportedArtifactState;
}
