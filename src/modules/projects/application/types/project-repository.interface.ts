import type { Project } from '@/modules/projects/domain/project.entity';
import type { PaginatedResult, PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Persistence port for projects. Application use-cases depend on this interface only; database and
 * ORM decisions are isolated in infrastructure implementations.
 */
export interface ProjectRepository {
	save(project: Project): Promise<void>;
	findById(projectId: EntityId): Promise<Project | null>;
	/** Project names are unique within a namespace, regardless of case. */
	findByName(namespaceId: EntityId, name: string): Promise<Project | null>;
	list(input: PaginationInput): Promise<PaginatedResult<Project>>;
	listByIds(
		projectIds: readonly EntityId[],
		input: PaginationInput,
	): Promise<PaginatedResult<Project>>;
	/** How many operations each project's current document holds; none without a document. */
	operationCounts(projectIds: readonly EntityId[]): Promise<ReadonlyMap<EntityId, number>>;
	delete(projectId: EntityId): Promise<boolean>;
}
