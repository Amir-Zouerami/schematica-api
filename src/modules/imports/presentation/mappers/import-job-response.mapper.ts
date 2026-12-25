import type { GetImportJobResult } from '@/modules/imports/application/types/get-import-job.result';
import type { ImportJobSummaryResult } from '@/modules/imports/application/types/import-job-summary.result';
import type { ListImportsResult } from '@/modules/imports/application/types/list-imports.result';

import type { ImportDetailResponseDto } from '../dto/import-detail-response.dto';
import type { ImportJobSummaryDto } from '../dto/import-job-summary.dto';
import type { ImportListResponseDto } from '../dto/import-list-response.dto';

import { toImportDocumentSummaryDto } from './import-response.mapper';

function toImportJobSummaryDto(importJob: ImportJobSummaryResult): ImportJobSummaryDto {
	return {
		id: importJob.id,
		projectId: importJob.projectId,
		sourceFormat: importJob.sourceFormat,
		status: importJob.status,
		summary: toImportDocumentSummaryDto(importJob.document),
		warningCount: importJob.warningCount,
		createdAt: importJob.createdAt,
		appliedAt: importJob.appliedAt,
	};
}

/** Maps import history into the public response. */
export function toImportListResponseDto(result: ListImportsResult): ImportListResponseDto {
	return { imports: result.imports.map(toImportJobSummaryDto) };
}
/** Maps one import-job detail into the public response contract. */
export function toImportDetailResponseDto(result: GetImportJobResult): ImportDetailResponseDto {
	return {
		id: result.id,
		projectId: result.projectId,
		sourceFormat: result.sourceFormat,
		status: result.status,
		summary: toImportDocumentSummaryDto(result.document),
		normalizedDocument: result.document.document as Record<string, unknown>,
		warnings: result.warnings,
		environments: result.environments.map((environment) => ({ ...environment })),
		createdAt: result.createdAt,
		appliedAt: result.appliedAt,
	};
}
