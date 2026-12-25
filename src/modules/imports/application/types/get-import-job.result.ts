import type { ImportJobStatus } from '@/modules/imports/domain/types/import-job-status.type';
import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';
import type { ImportWarning } from '@/modules/imports/domain/types/import-warning.interface';
import type { ImportedEnvironmentSummary } from '@/modules/imports/domain/types/imported-environment-summary.interface';
import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Full import-job detail returned when a user reopens the import preview screen. */
export interface GetImportJobResult {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly sourceFormat: ImportSourceFormat;
	readonly status: ImportJobStatus;
	readonly document: OpenApiDocumentState;
	readonly warnings: readonly ImportWarning[];
	readonly environments: readonly ImportedEnvironmentSummary[];
	readonly createdAt: string;
	readonly appliedAt: string | null;
}
