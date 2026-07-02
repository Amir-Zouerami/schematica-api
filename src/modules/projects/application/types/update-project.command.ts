import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ProjectValidationSettings } from '@/modules/projects/domain/types/project-validation-settings.interface';

/**
 * Command for partial project updates. Undefined fields are ignored; null description means the
 * user explicitly cleared the field.
 */
export interface UpdateProjectCommand {
	readonly projectId: EntityId;
	readonly actorUserId: EntityId;
	readonly name?: string;
	readonly description?: string | null;
	readonly validation?: Partial<ProjectValidationSettings>;
}
