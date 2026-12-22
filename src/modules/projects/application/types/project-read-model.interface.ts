import type { ProjectLink } from '@/modules/projects/domain/types/project-link.interface';
import type { ProjectValidationSettings } from '@/modules/projects/domain/types/project-validation-settings.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Read model returned by project use-cases. Controllers map this to DTOs, keeping presentation
 * details out of application code.
 */
export interface ProjectReadModel {
	readonly id: EntityId;
	readonly namespaceId: EntityId;
	readonly name: string;
	readonly description: string | null;
	readonly validation: ProjectValidationSettings;
	readonly links: readonly ProjectLink[];
	/** The operations in the project's current API document, 0 before one is imported. */
	readonly operationCount: number;
	readonly createdAt: string;
	readonly updatedAt: string;
}
