import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Everyone who should hear about what happens in a project. */
export interface ProjectAudience {
	listUserIds(projectId: EntityId): Promise<readonly EntityId[]>;
}
