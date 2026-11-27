import type { ProjectLink } from '@/modules/projects/domain/types/project-link.interface';
import type { ProjectValidationSettings } from '@/modules/projects/domain/types/project-validation-settings.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Read model returned by project use-cases. Controllers map this to DTOs, keeping presentation
 * details out of application code.
 */
export interface ProjectReadModel {
	readonly id: EntityId;
	readonly name: string;
	readonly description: string | null;
	readonly validation: ProjectValidationSettings;
	readonly links: readonly ProjectLink[];
	readonly createdAt: string;
	readonly updatedAt: string;
}
