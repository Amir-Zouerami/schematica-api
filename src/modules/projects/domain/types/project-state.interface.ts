import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ProjectLink } from './project-link.interface';
import type { ProjectValidationSettings } from './project-validation-settings.interface';

/**
 * Persistable project state. Domain behavior lives on Project; repositories may map this shape to
 * tables/documents without exposing database-specific records to application use-cases.
 */
export interface ProjectState {
	readonly id: EntityId;
	/** The namespace the project is filed in. Names are unique within one. */
	readonly namespaceId: EntityId;
	readonly name: string;
	readonly description: string | null;
	readonly validation: ProjectValidationSettings;
	readonly links: readonly ProjectLink[];
	readonly createdAt: Date;
	readonly updatedAt: Date;
}
