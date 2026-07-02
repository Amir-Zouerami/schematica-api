import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ImportJob } from '@/modules/imports/domain/import-job.entity';

/**
 * Persistence port for staged import jobs. Durable implementations store preview snapshots so users
 * can inspect/apply imports without reparsing raw external input.
 */
export interface ImportJobRepository {
	save(importJob: ImportJob): Promise<void>;
	findById(importJobId: EntityId): Promise<ImportJob | null>;
	listByProjectId(projectId: EntityId): Promise<readonly ImportJob[]>;
}
