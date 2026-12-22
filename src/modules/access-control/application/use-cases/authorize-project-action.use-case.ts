import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { getProjectPermissionsForRole } from '@/modules/access-control/domain/project-permissions';
import { ApplicationError } from '@/shared/application/application-error';

import type { AuthorizeProjectActionCommand } from '../types/authorize-project-action.command';
import type { ProjectRoleResolver } from '../types/project-role-resolver.interface';

import { PROJECT_ROLE_RESOLVER } from '../tokens/access-control.tokens';

/**
 * Central project authorization use-case. Every future project-scoped module should call this before
 * touching protected state instead of duplicating role checks in controllers or repositories.
 */
@Injectable()
export class AuthorizeProjectActionUseCase
	implements ProjectAuthorizer, UseCase<AuthorizeProjectActionCommand, void>
{
	constructor(
		@Inject(PROJECT_ROLE_RESOLVER)
		private readonly roles: ProjectRoleResolver,
	) {}

	async execute(command: AuthorizeProjectActionCommand): Promise<void> {
		const role = await this.roles.resolve(command.projectId, command.actorUserId);
		if (role === null) {
			throw new ApplicationError(
				'FORBIDDEN',
				'You do not have access to this project. Ask an owner to give you a role in it.',
			);
		}

		const permissions = getProjectPermissionsForRole(role);
		if (!permissions.includes(command.permission)) {
			throw new ApplicationError(
				'FORBIDDEN',
				`Your role in this project (${role}) does not allow this. Ask an owner for a role that does.`,
				{
					details: {
						role,
						permission: command.permission,
					},
				},
			);
		}
	}
}
