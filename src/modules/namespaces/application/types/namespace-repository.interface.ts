import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { Namespace } from '@/modules/namespaces/domain/namespace.entity';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface NamespaceRepository {
	list(): Promise<readonly Namespace[]>;
	findById(namespaceId: EntityId): Promise<Namespace | null>;
	/** Namespace names are unique regardless of case. */
	findByName(name: string): Promise<Namespace | null>;
	save(namespace: Namespace): Promise<void>;
	delete(namespaceId: EntityId): Promise<boolean>;
	countProjects(namespaceId: EntityId): Promise<number>;
	/** Each namespace's roles for one person, given directly or through teams. */
	listRolesOf(userId: EntityId): Promise<ReadonlyMap<EntityId, readonly ProjectRole[]>>;
}
