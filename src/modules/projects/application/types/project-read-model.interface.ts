import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ProjectValidationSettings } from '@/modules/projects/domain/types/project-validation-settings.interface';

/**
 * Read model returned by project use-cases. Controllers map this to DTOs, keeping presentation
 * details out of application code.
 */
export interface ProjectReadModel {
	readonly id: EntityId;
	readonly name: string;
	readonly description: string | null;
	readonly validation: ProjectValidationSettings;
	readonly createdAt: string;
	readonly updatedAt: string;
}
