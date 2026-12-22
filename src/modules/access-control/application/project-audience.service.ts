import { Inject, Injectable } from '@nestjs/common';

import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ProjectAudience } from './types/project-audience.interface';
import type { ProjectGrantRepository } from './types/project-grant-repository.interface';
import type { ProjectMembershipRepository } from './types/project-membership-repository.interface';

import {
	PROJECT_GRANT_REPOSITORY,
	PROJECT_MEMBERSHIP_REPOSITORY,
} from './tokens/access-control.tokens';

@Injectable()
export class ProjectAudienceService implements ProjectAudience {
	constructor(
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
		@Inject(PROJECT_GRANT_REPOSITORY)
		private readonly grants: ProjectGrantRepository,
	) {}

	async listUserIds(projectId: EntityId): Promise<readonly EntityId[]> {
		const [members, teamMembers, namespaceMembers, grants] = await Promise.all([
			this.memberships.listByProjectId(projectId),
			this.grants.listTeamMemberIds(projectId),
			this.grants.listNamespaceUserIds(projectId),
			this.grants.get(projectId),
		]);
		const denied = new Set(grants.deniedUserIds);
		const everyone = [
			...members.map((member) => member.userId),
			...teamMembers,
			...namespaceMembers,
		];
		return [...new Set(everyone)].filter((userId) => !denied.has(userId));
	}
}
