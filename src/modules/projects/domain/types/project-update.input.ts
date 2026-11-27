import type { ProjectLink } from './project-link.interface';
import type { ProjectValidationSettings } from './project-validation-settings.interface';

export interface ProjectUpdateInput {
	readonly name?: string;
	readonly description?: string | null;
	readonly validation?: Partial<ProjectValidationSettings>;
	readonly links?: readonly ProjectLink[];
}
