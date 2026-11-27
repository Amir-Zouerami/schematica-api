import type { ImportJobStatus } from '@/modules/imports/domain/types/import-job-status.type';
import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';
import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Compact import-job history row for project import timelines. */
export interface ImportJobSummaryResult {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly sourceFormat: ImportSourceFormat;
	readonly status: ImportJobStatus;
	readonly document: OpenApiDocumentState;
	readonly warningCount: number;
	readonly createdAt: string;
	readonly appliedAt: string | null;
}
