import type { ImportJobSummaryResult } from './import-job-summary.result';

/** Result for listing import history. */
export interface ListImportsResult {
	readonly imports: readonly ImportJobSummaryResult[];
}
