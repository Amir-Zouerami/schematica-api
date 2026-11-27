import type { ExportJob } from '@/modules/exports/domain/export-job.entity';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ExportJobSummary } from './export-job-summary.interface';

/** Persistence port for completed export artifacts and history. */
export interface ExportJobRepository {
	save(exportJob: ExportJob): Promise<void>;
	findById(exportJobId: EntityId): Promise<ExportJob | null>;
	listByProjectId(projectId: EntityId): Promise<readonly ExportJob[]>;
	/** History rows without the artifact content, which can be megabytes per export. */
	listSummariesByProjectId(projectId: EntityId): Promise<readonly ExportJobSummary[]>;
	deleteByProject(projectId: EntityId): Promise<void>;
}
