import { Inject, Injectable } from '@nestjs/common';

import type { AccountDirectory } from '@/shared/application/types/account-directory.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ACCOUNT_DIRECTORY } from '@/shared/application/tokens/account-directory.token';

import type { ProjectRole } from '../domain/types/project-role.type';
import type { ProjectGrantRepository } from './types/project-grant-repository.interface';
import type { ProjectMembershipRepository } from './types/project-membership-repository.interface';
import type { ProjectRoleResolver } from './types/project-role-resolver.interface';

import { resolveProjectRole } from '../domain/resolve-project-role';
import {
	PROJECT_GRANT_REPOSITORY,
	PROJECT_MEMBERSHIP_REPOSITORY,
} from './tokens/access-control.tokens';

@Injectable()
export class ProjectRoleService implements ProjectRoleResolver {
	constructor(
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
		@Inject(PROJECT_GRANT_REPOSITORY)
		private readonly grants: ProjectGrantRepository,
		@Inject(ACCOUNT_DIRECTORY)
		private readonly accounts: AccountDirectory,
	) {}

	async resolve(projectId: EntityId, userId: EntityId): Promise<ProjectRole | null> {
		const [isAdmin, denied, membership, teamRoles, namespaceRoles] = await Promise.all([
			this.isAdmin(userId),
			this.grants.isDenied(projectId, userId),
			this.memberships.findByProjectAndUser(projectId, userId),
			this.grants.listTeamRoles(projectId, userId),
			this.grants.listNamespaceRoles(projectId, userId),
		]);
		return resolveProjectRole({
			isAdmin,
			denied,
			directRole: membership?.role ?? null,
			teamRoles,
			namespaceRoles,
		});
	}

	async listProjectIds(userId: EntityId): Promise<readonly EntityId[]> {
		const [direct, granted, denied] = await Promise.all([
			this.memberships.listProjectIdsByUser(userId),
			this.grants.listProjectIdsGrantedTo(userId),
			this.grants.listDeniedProjectIds(userId),
		]);
		const shut = new Set(denied);
		return [...new Set([...direct, ...granted])].filter((id) => !shut.has(id));
	}

	private async isAdmin(userId: EntityId): Promise<boolean> {
		const account = await this.accounts.findUser(userId);
		return account?.status === 'active' && account.systemRole === 'admin';
	}
}
