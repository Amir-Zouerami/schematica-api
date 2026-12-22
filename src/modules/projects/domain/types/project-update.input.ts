import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ProjectLink } from './project-link.interface';
import type { ProjectValidationSettings } from './project-validation-settings.interface';

export interface ProjectUpdateInput {
	readonly namespaceId?: EntityId;
	readonly name?: string;
	readonly description?: string | null;
	readonly validation?: Partial<ProjectValidationSettings>;
	readonly links?: readonly ProjectLink[];
}
