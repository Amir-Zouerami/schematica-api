import { createHash } from 'node:crypto';

import type { ProjectAccessList } from './types/project-access-list.interface';

/** Identifies one exact state of a project's access list, whatever order it is held in. */
export function projectAccessEtag(access: ProjectAccessList): string {
	const canonical = JSON.stringify([
		access.members.map(({ userId, role }) => `${userId}:${role}`).sort(),
		access.teams.map(({ teamId, role }) => `${teamId}:${role}`).sort(),
		[...access.deniedUserIds].sort(),
	]);
	return `W/"access-${createHash('sha256').update(canonical).digest('hex').slice(0, 32)}"`;
}
