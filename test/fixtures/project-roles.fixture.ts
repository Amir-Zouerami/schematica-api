import type { ProjectGrantRepository } from '@/modules/access-control/application/types/project-grant-repository.interface';
import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import type { AccountDirectory } from '@/shared/application/types/account-directory.interface';

import { ProjectRoleService } from '@/modules/access-control/application/project-role.service';

export const noGrants: ProjectGrantRepository = {
	get: async () => ({ teams: [], deniedUserIds: [] }),
	replace: async () => undefined,
	listTeamRoles: async () => [],
	listProjectIdsByTeamMember: async () => [],
	isDenied: async () => false,
	listDeniedProjectIds: async () => [],
	listTeamMemberIds: async () => [],
};

const noAccounts: Pick<AccountDirectory, 'findUser'> = { findUser: async () => null };

/** Roles that come from memberships alone: no teams, no denials, no administrators. */
export function rolesFromMemberships(memberships: ProjectMembershipRepository): ProjectRoleService {
	return new ProjectRoleService(memberships, noGrants, noAccounts as AccountDirectory);
}
