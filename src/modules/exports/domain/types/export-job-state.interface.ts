import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ExportedArtifactState } from './exported-artifact-state.interface';

export const exportJobStatuses = ['completed'] as const;

export type ExportJobStatus = (typeof exportJobStatuses)[number];

/** Durable export history record. Content is retained so browser, CLI, and binary users can redownload
 * the exact artifact that was generated instead of hoping plugin defaults have not changed later.
 */
export interface ExportJobState {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly actorUserId: EntityId;
	readonly status: ExportJobStatus;
	readonly artifact: ExportedArtifactState;
	readonly createdAt: Date;
}
