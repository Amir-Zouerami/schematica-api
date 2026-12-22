import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Who may put projects into a namespace. */
export interface NamespaceAccess {
	/** Refuses with `RESOURCE_NOT_FOUND` for an unknown namespace and `FORBIDDEN` for anyone else. */
	requireCanCreateProjects(namespaceId: EntityId, userId: EntityId): Promise<void>;
	/** Whether the person may, for callers that carry on without when they may not. */
	canCreateProjects(namespaceId: EntityId, userId: EntityId): Promise<boolean>;
}
