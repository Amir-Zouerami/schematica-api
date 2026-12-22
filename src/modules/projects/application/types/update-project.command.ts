import type { ProjectLink } from '@/modules/projects/domain/types/project-link.interface';
import type { ProjectValidationSettings } from '@/modules/projects/domain/types/project-validation-settings.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Command for partial project updates. Undefined fields are ignored; null description means the
 * user explicitly cleared the field.
 */
export interface UpdateProjectCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	/** The state the caller was editing. */
	readonly expectedEtag: string;
	/** Moves the project. The actor needs the right to create projects in the new namespace. */
	readonly namespaceId?: EntityId;
	readonly name?: string;
	readonly description?: string | null;
	readonly validation?: Partial<ProjectValidationSettings>;
	readonly links?: readonly ProjectLink[];
}
