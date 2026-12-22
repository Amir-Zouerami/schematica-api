import { Inject, Injectable } from '@nestjs/common';

import type { NamespaceState } from '@/modules/namespaces/domain/types/namespace-state.interface';
import type { AccountDirectory } from '@/shared/application/types/account-directory.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { InstanceAuthorizer } from '@/shared/application/types/instance-authorizer.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { canCreateProjects } from '@/modules/namespaces/domain/can-create-projects';
import { ACCOUNT_DIRECTORY } from '@/shared/application/tokens/account-directory.token';
import { INSTANCE_AUTHORIZER } from '@/shared/application/tokens/instance-authorizer.token';

import type { NamespaceRepository } from '../types/namespace-repository.interface';

import { NAMESPACE_REPOSITORY } from '../tokens/namespaces.tokens';

export interface ListNamespacesQuery {
	readonly actor: AuthenticatedActor;
	/** Administrators read who holds which role, to manage it. */
	readonly withAccess: boolean;
}

export interface ListedNamespace {
	readonly state: NamespaceState;
	/** Whether the caller may put projects in this namespace. */
	readonly canCreateProjects: boolean;
}

/** Every signed-in person sees the namespaces, to file projects in them. */
@Injectable()
export class ListNamespacesUseCase implements UseCase<
	ListNamespacesQuery,
	readonly ListedNamespace[]
> {
	constructor(
		@Inject(NAMESPACE_REPOSITORY) private readonly namespaces: NamespaceRepository,
		@Inject(INSTANCE_AUTHORIZER) private readonly instance: InstanceAuthorizer,
		@Inject(ACCOUNT_DIRECTORY) private readonly accounts: AccountDirectory,
	) {}

	async execute({ actor, withAccess }: ListNamespacesQuery): Promise<readonly ListedNamespace[]> {
		if (withAccess) await this.instance.requireAdmin(actor);

		const [namespaces, roles, account] = await Promise.all([
			this.namespaces.list(),
			this.namespaces.listRolesOf(actor.userId),
			this.accounts.findUser(actor.userId),
		]);
		const isAdmin = account?.status === 'active' && account.systemRole === 'admin';
		const guest = account?.systemRole === 'guest';

		return namespaces.map((namespace) => {
			const state = namespace.toState();
			return {
				state,
				canCreateProjects:
					!guest &&
					canCreateProjects({
						isAdmin,
						openCreation: state.openCreation,
						roles: roles.get(state.id) ?? [],
					}),
			};
		});
	}
}
