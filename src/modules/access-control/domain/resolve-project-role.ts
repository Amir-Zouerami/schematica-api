import type { ProjectRole } from './types/project-role.type';

const rank: Readonly<Record<ProjectRole, number>> = { viewer: 1, editor: 2, owner: 3 };

export interface ProjectRoleSources {
	/** Instance administrators have full access whatever a project's lists say. */
	readonly isAdmin: boolean;
	readonly denied: boolean;
	readonly directRole: ProjectRole | null;
	readonly teamRoles: readonly ProjectRole[];
}

/** A denial beats every grant; otherwise the strongest of the direct and team roles applies. */
export function resolveProjectRole(sources: ProjectRoleSources): ProjectRole | null {
	if (sources.isAdmin) return 'owner';
	if (sources.denied) return null;
	const roles = [
		...sources.teamRoles,
		...(sources.directRole === null ? [] : [sources.directRole]),
	];
	return roles.sort((left, right) => rank[right] - rank[left])[0] ?? null;
}
