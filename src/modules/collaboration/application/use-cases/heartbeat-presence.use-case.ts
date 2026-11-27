import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { CollaborationPresence } from '@/modules/collaboration/domain/collaboration-presence.entity';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';
import { createEntityId } from '@/shared/domain/entity-id';

import type { HeartbeatPresenceCommand } from '../types/collaboration-commands';
import type { CollaborationPolicy } from '../types/collaboration-policy.interface';
import type { CollaborationRepository } from '../types/collaboration-repository.interface';
import type { CollaborationPresenceResult } from '../types/collaboration-results';

import { toCollaborationActorState } from '../support/collaboration-actor.mapper';
import { COLLABORATION_POLICY, COLLABORATION_REPOSITORY } from '../tokens/collaboration.tokens';

/** Records or refreshes the current user's project presence. */
@Injectable()
export class HeartbeatPresenceUseCase implements UseCase<
	HeartbeatPresenceCommand,
	CollaborationPresenceResult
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

	async execute(command: HeartbeatPresenceCommand): Promise<CollaborationPresenceResult> {
		await this.authorize.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'api_document.read',
		});

		return this.transactions.withTransaction(
			async () => {
				const now = this.clock.now();
				await this.collaboration.deleteExpired(now);
				const existing = (await this.collaboration.listPresence(command.projectId)).find(
					(presence) => presence.userId === command.actor.userId,
				);
				const expiresAt = new Date(now.getTime() + this.policy.presenceTtlSeconds * 1000);

				const presence =
					existing ??
					CollaborationPresence.create({
						id: createEntityId(),
						projectId: command.projectId,
						actor: toCollaborationActorState(command.actor),
						status: command.status,
						resource: command.resource,
						clientId: command.clientId ?? null,
						connectionId: command.connectionId ?? null,
						now,
						expiresAt,
					});

				if (existing !== undefined) {
					presence.refresh({
						actor: toCollaborationActorState(command.actor),
						status: command.status,
						resource: command.resource,
						clientId: command.clientId ?? null,
						connectionId: command.connectionId ?? null,
						now,
						expiresAt,
					});
				}

				await this.collaboration.savePresence(presence);
				return { presence: presence.toState() };
			},
			{ label: 'collaboration_presence.heartbeat' },
		);
	}
}
