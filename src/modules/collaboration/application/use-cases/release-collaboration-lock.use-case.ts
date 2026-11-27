import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { ApplicationError } from '@/shared/application/application-error';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ReleaseCollaborationLockCommand } from '../types/collaboration-commands';
import type { CollaborationRepository } from '../types/collaboration-repository.interface';
import type { ReleaseCollaborationLockResult } from '../types/collaboration-results';

import { COLLABORATION_REPOSITORY } from '../tokens/collaboration.tokens';

/** Releases a lock owned by the current editor. */
@Injectable()
export class ReleaseCollaborationLockUseCase implements UseCase<
	ReleaseCollaborationLockCommand,
	ReleaseCollaborationLockResult
> {
	constructor(
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorize: ProjectAuthorizer,
		@Inject(COLLABORATION_REPOSITORY)
		private readonly collaboration: CollaborationRepository,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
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
					actor: toAuditActor(command.actor),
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
