import type { ExportJobSummary } from './export-job-summary.interface';

export interface ListExportsResult {
	readonly exports: readonly ExportJobSummary[];
}
