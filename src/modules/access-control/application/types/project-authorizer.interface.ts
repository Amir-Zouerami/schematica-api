import type { AuthorizeProjectActionCommand } from '@/modules/access-control/application/types/authorize-project-action.command';

/** Decides whether a person may perform an action in a project, and refuses if not. */
export interface ProjectAuthorizer {
	execute(command: AuthorizeProjectActionCommand): Promise<void>;
}
