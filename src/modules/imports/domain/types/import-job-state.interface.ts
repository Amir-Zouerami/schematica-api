import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ImportJobStatus } from './import-job-status.type';
import type { ImportSourceFormat } from './import-source-format.type';
import type { ImportWarning } from './import-warning.interface';
import type { ImportedEnvironment } from './imported-environment.interface';

/**
 * Persistable import job state. It stores the normalized document snapshot produced at preview time
 * so apply can remain deterministic even if plugins evolve later.
 */
export interface ImportJobState {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly sourceFormat: ImportSourceFormat;
	readonly status: ImportJobStatus;
	readonly document: OpenApiDocumentState;
	readonly warnings: readonly ImportWarning[];
	/** Created in the project when the import is applied, if the person applying may manage environments. */
	readonly environments: readonly ImportedEnvironment[];
	readonly createdAt: Date;
	readonly appliedAt: Date | null;
}
