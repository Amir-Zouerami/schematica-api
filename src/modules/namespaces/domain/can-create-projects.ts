import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';

export interface CreationSources {
	readonly isAdmin: boolean;
	readonly openCreation: boolean;
	/** The person's roles on the namespace, directly and through teams. */
	readonly roles: readonly ProjectRole[];
}

/** Administrators and editors or owners of a namespace may put projects in it; so may anyone when it is open. */
export function canCreateProjects(sources: CreationSources): boolean {
	return (
		sources.isAdmin ||
		sources.openCreation ||
		sources.roles.some((role) => role === 'editor' || role === 'owner')
	);
}
