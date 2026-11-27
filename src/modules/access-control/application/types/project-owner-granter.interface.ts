import type { GrantProjectOwnerCommand } from '@/modules/access-control/application/types/grant-project-owner.command';

/** Makes a person the owner of a project. */
export interface ProjectOwnerGranter {
	execute(command: GrantProjectOwnerCommand): Promise<void>;
}
