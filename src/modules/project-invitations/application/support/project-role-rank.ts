import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';

const roleRanks: Readonly<Record<ProjectRole, number>> = {
	viewer: 1,
	editor: 2,
	owner: 3,
};

/** Invitation acceptance must never downgrade an existing stronger role such as project owner. */
export function strongestProjectRole(left: ProjectRole, right: ProjectRole): ProjectRole {
	return roleRanks[left] >= roleRanks[right] ? left : right;
}
