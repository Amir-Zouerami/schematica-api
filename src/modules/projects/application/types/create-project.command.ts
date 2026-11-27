import type { ProjectLink } from '@/modules/projects/domain/types/project-link.interface';
import type { ProjectValidationSettings } from '@/modules/projects/domain/types/project-validation-settings.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';

/**
 * Command for creating the top-level container that will later hold OpenAPI documents, teams,
 * environments, import jobs, and collaboration state.
 */
export interface CreateProjectCommand {
	readonly actor: AuthenticatedActor;
	readonly name: string;
	readonly description?: string | null;
	readonly validation?: Partial<ProjectValidationSettings>;
	readonly links?: readonly ProjectLink[];
}
