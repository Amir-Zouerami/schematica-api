import type { ProjectRole } from './types/project-role.type';

const rank: Readonly<Record<ProjectRole, number>> = { viewer: 1, editor: 2, owner: 3 };

export interface ProjectRoleSources {
	/** Instance administrators have full access whatever a project's lists say. */
	readonly isAdmin: boolean;
	readonly denied: boolean;
	readonly directRole: ProjectRole | null;
	readonly teamRoles: readonly ProjectRole[];
	/** What the project's namespace gives the person, directly and through teams. */
	readonly namespaceRoles: readonly ProjectRole[];
}

/**
 * A denial beats every grant. Access given on the project itself, directly or through a team, is
 * more specific than what the namespace gives, so it replaces the namespace's roles entirely, which
 * is how a project can hold someone below their namespace role. Within one level the strongest wins.
 */
export function resolveProjectRole(sources: ProjectRoleSources): ProjectRole | null {
	if (sources.isAdmin) return 'owner';
	if (sources.denied) return null;
	const onProject = [
		...sources.teamRoles,
		...(sources.directRole === null ? [] : [sources.directRole]),
	];
	const roles = onProject.length > 0 ? onProject : sources.namespaceRoles;
	return [...roles].sort((left, right) => rank[right] - rank[left])[0] ?? null;
}
