import { Inject, Injectable } from '@nestjs/common';

import type { AccountDirectory } from '@/shared/application/types/account-directory.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ApplicationError } from '@/shared/application/application-error';
import { ACCOUNT_DIRECTORY } from '@/shared/application/tokens/account-directory.token';

import type { NamespaceAccess } from './types/namespace-access.interface';
import type { NamespaceRepository } from './types/namespace-repository.interface';

import { canCreateProjects } from '../domain/can-create-projects';
import { NAMESPACE_REPOSITORY } from './tokens/namespaces.tokens';

type Decision = 'unknown-namespace' | 'guest' | 'refused' | 'allowed';

@Injectable()
export class NamespaceAccessService implements NamespaceAccess {
	constructor(
		@Inject(NAMESPACE_REPOSITORY) private readonly namespaces: NamespaceRepository,
		@Inject(ACCOUNT_DIRECTORY) private readonly accounts: AccountDirectory,
	) {}

	async requireCanCreateProjects(namespaceId: EntityId, userId: EntityId): Promise<void> {
		switch (await this.decide(namespaceId, userId)) {
			case 'unknown-namespace':
				throw new ApplicationError('RESOURCE_NOT_FOUND', 'Namespace was not found.');
			case 'guest':
				throw new ApplicationError('FORBIDDEN', 'Guests cannot create projects.');
			case 'refused':
				throw new ApplicationError(
					'FORBIDDEN',
					'You may not create projects in this namespace.',
				);
			case 'allowed':
				return;
		}
	}

	async canCreateProjects(namespaceId: EntityId, userId: EntityId): Promise<boolean> {
		return (await this.decide(namespaceId, userId)) === 'allowed';
	}

	private async decide(namespaceId: EntityId, userId: EntityId): Promise<Decision> {
		const [namespace, roles, account] = await Promise.all([
			this.namespaces.findById(namespaceId),
			this.namespaces.listRolesOf(userId),
			this.accounts.findUser(userId),
		]);
		if (namespace === null) return 'unknown-namespace';
		if (account?.systemRole === 'guest') return 'guest';
		return canCreateProjects({
			isAdmin: account?.status === 'active' && account.systemRole === 'admin',
			openCreation: namespace.toState().openCreation,
			roles: roles.get(namespaceId) ?? [],
		})
			? 'allowed'
			: 'refused';
	}
}
