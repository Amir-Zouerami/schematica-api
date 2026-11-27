import { Inject, Injectable } from '@nestjs/common';

import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { ApplicationError } from '@/shared/application/application-error';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ReleaseCollaborationLockCommand } from '../types/collaboration-commands';
import type { CollaborationRepository } from '../types/collaboration-repository.interface';
import type { ReleaseCollaborationLockResult } from '../types/collaboration-results';

import { toAuditActorState } from '../support/audit-actor.mapper';
import { COLLABORATION_REPOSITORY } from '../tokens/collaboration.tokens';

/** Releases a lock owned by the current editor. */
@Injectable()
export class ReleaseCollaborationLockUseCase implements UseCase<
	ReleaseCollaborationLockCommand,
	ReleaseCollaborationLockResult
> {
	constructor(
		private readonly authorize: AuthorizeProjectActionUseCase,
		@Inject(COLLABORATION_REPOSITORY)
		private readonly collaboration: CollaborationRepository,
		private readonly audit: RecordAuditEventUseCase,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
	) {}

	async execute(
		command: ReleaseCollaborationLockCommand,
	): Promise<ReleaseCollaborationLockResult> {
		await this.authorize.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'api_document.update',
		});

		return this.transactions.withTransaction(
			async () => {
				const lock = await this.collaboration.findLockById(
					command.projectId,
					command.lockId,
				);
				if (lock === null) return { released: true };

				if (!lock.isOwnedBy(command.actor.userId)) {
					throw new ApplicationError(
						'FORBIDDEN',
						'Only the lock owner can release this collaboration lock.',
					);
				}

				await this.collaboration.deleteLock(command.projectId, command.lockId);
				await this.audit.execute({
					projectId: command.projectId,
					action: 'collaboration.lock_released',
					actor: toAuditActorState(command.actor),
					subject: { type: 'collaboration_lock', id: command.lockId },
					summary: 'A collaboration edit lock was released.',
					metadata: {
						resourceKind: lock.toState().resource.kind,
						resourceKey: lock.toState().resource.key,
					},
				});

				return { released: true };
			},
			{ label: 'collaboration_lock.release' },
		);
	}
}
