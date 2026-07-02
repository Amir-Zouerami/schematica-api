import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ExportJob } from '@/modules/exports/domain/export-job.entity';

/** Persistence port for completed export artifacts and history. */
export interface ExportJobRepository {
	save(exportJob: ExportJob): Promise<void>;
	findById(exportJobId: EntityId): Promise<ExportJob | null>;
	listByProjectId(projectId: EntityId): Promise<readonly ExportJob[]>;
	deleteByProject(projectId: EntityId): Promise<void>;
}
