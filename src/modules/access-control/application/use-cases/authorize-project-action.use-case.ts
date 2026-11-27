import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { getProjectPermissionsForRole } from '@/modules/access-control/domain/project-permissions';
import { ApplicationError } from '@/shared/application/application-error';

import type { AuthorizeProjectActionCommand } from '../types/authorize-project-action.command';
import type { ProjectMembershipRepository } from '../types/project-membership-repository.interface';

import { PROJECT_MEMBERSHIP_REPOSITORY } from '../tokens/access-control.tokens';

/**
 * Central project authorization use-case. Every future project-scoped module should call this before
 * touching protected state instead of duplicating role checks in controllers or repositories.
 */
@Injectable()
export class AuthorizeProjectActionUseCase
	implements ProjectAuthorizer, UseCase<AuthorizeProjectActionCommand, void>
{
	constructor(
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
	) {}

	async execute(command: AuthorizeProjectActionCommand): Promise<void> {
		const membership = await this.memberships.findByProjectAndUser(
			command.projectId,
			command.actorUserId,
		);
		if (membership === null) {
			throw new ApplicationError('FORBIDDEN', 'You are not a member of this project.');
		}

		const permissions = getProjectPermissionsForRole(membership.role);
		if (!permissions.includes(command.permission)) {
			throw new ApplicationError(
				'FORBIDDEN',
				'Your project role does not allow this operation.',
				{
					details: {
						role: membership.role,
						permission: command.permission,
					},
				},
			);
		}
	}
}
