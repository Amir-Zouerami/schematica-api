import type { ApiEnvironment } from '@/modules/api-environments/domain/api-environment.entity';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Repository port for project-scoped API environments. */
export interface ApiEnvironmentRepository {
	save(environment: ApiEnvironment): Promise<void>;
	findById(environmentId: EntityId): Promise<ApiEnvironment | null>;
	findByProjectAndName(projectId: EntityId, name: string): Promise<ApiEnvironment | null>;
	listByProject(projectId: EntityId): Promise<readonly ApiEnvironment[]>;
	delete(environmentId: EntityId): Promise<boolean>;
	deleteByProject(projectId: EntityId): Promise<void>;
}
