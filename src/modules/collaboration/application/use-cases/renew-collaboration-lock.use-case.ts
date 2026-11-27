import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { RenewCollaborationLockCommand } from '../types/collaboration-commands';
import type { CollaborationPolicy } from '../types/collaboration-policy.interface';
import type { CollaborationRepository } from '../types/collaboration-repository.interface';
import type { CollaborationLockResult } from '../types/collaboration-results';

import { COLLABORATION_POLICY, COLLABORATION_REPOSITORY } from '../tokens/collaboration.tokens';

/** Extends an existing lock. Only the owner can renew it. */
@Injectable()
export class RenewCollaborationLockUseCase implements UseCase<
	RenewCollaborationLockCommand,
	CollaborationLockResult
> {
	constructor(
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorize: ProjectAuthorizer,
		@Inject(COLLABORATION_REPOSITORY)
		private readonly collaboration: CollaborationRepository,
		@Inject(COLLABORATION_POLICY)
		private readonly policy: CollaborationPolicy,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
	) {}

	async execute(command: RenewCollaborationLockCommand): Promise<CollaborationLockResult> {
		await this.authorize.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'api_document.update',
		});

		return this.transactions.withTransaction(
			async () => {
				const now = this.clock.now();
				await this.collaboration.deleteExpired(now);
				const lock = await this.collaboration.findLockById(
					command.projectId,
					command.lockId,
				);
				if (lock === null) {
					throw new ApplicationError(
						'RESOURCE_NOT_FOUND',
						'Collaboration lock was not found.',
					);
				}

				if (!lock.isOwnedBy(command.actor.userId)) {
					throw new ApplicationError(
						'FORBIDDEN',
						'Only the lock owner can renew this collaboration lock.',
					);
				}

				lock.renew({
					now,
					expiresAt: new Date(now.getTime() + this.policy.lockTtlSeconds * 1000),
					reason: command.reason ?? null,
					clientId: command.clientId ?? null,
				});

				await this.collaboration.saveLock(lock);
				return { lock: lock.toState() };
			},
			{ label: 'collaboration_lock.renew' },
		);
	}
}
