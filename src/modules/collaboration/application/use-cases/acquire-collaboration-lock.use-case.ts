import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { CollaborationLock } from '@/modules/collaboration/domain/collaboration-lock.entity';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';
import { createEntityId } from '@/shared/domain/entity-id';

import type { AcquireCollaborationLockCommand } from '../types/collaboration-commands';
import type { CollaborationPolicy } from '../types/collaboration-policy.interface';
import type { CollaborationRepository } from '../types/collaboration-repository.interface';
import type { CollaborationLockResult } from '../types/collaboration-results';

import { toCollaborationActorState } from '../support/collaboration-actor.mapper';
import { COLLABORATION_POLICY, COLLABORATION_REPOSITORY } from '../tokens/collaboration.tokens';

/** Acquires an exclusive short-lived edit lock for one project resource. */
@Injectable()
export class AcquireCollaborationLockUseCase implements UseCase<
	AcquireCollaborationLockCommand,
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
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
	) {}

	async execute(command: AcquireCollaborationLockCommand): Promise<CollaborationLockResult> {
		await this.authorize.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'api_document.update',
		});

		return this.transactions.withTransaction(
			async () => {
				const now = this.clock.now();
				await this.collaboration.deleteExpired(now);
				const existing = await this.collaboration.findLockByResourceKey(
					command.projectId,
					command.resource.key,
				);
				const expiresAt = new Date(now.getTime() + this.policy.lockTtlSeconds * 1000);

				if (existing !== null && !existing.isOwnedBy(command.actor.userId)) {
					throw new ApplicationError(
						'RESOURCE_CONFLICT',
						'This resource is currently locked by another editor.',
						{
							details: {
								lock: toConflictLockDetails(existing.toState()),
							},
						},
					);
				}

				const lock =
					existing ??
					CollaborationLock.create({
						id: createEntityId(),
						projectId: command.projectId,
						resource: command.resource,
						owner: toCollaborationActorState(command.actor),
						reason: command.reason ?? null,
						clientId: command.clientId ?? null,
						now,
						expiresAt,
					});

				if (existing !== null) {
					lock.renew({
						now,
						expiresAt,
						reason: command.reason ?? null,
						clientId: command.clientId ?? null,
					});
				}

				await this.collaboration.saveLock(lock);

				if (existing === null) {
					await this.audit.execute({
						projectId: command.projectId,
						action: 'collaboration.lock_acquired',
						actor: toAuditActor(command.actor),
						subject: { type: 'collaboration_lock', id: lock.id },
						summary: 'A collaboration edit lock was acquired.',
						metadata: {
							resourceKind: command.resource.kind,
							resourceKey: command.resource.key,
						},
					});
				}

				return { lock: lock.toState() };
			},
			{ label: 'collaboration_lock.acquire' },
		);
	}
}

function toConflictLockDetails(
	lock: ReturnType<CollaborationLock['toState']>,
): Record<string, unknown> {
	return {
		id: lock.id,
		ownerUserId: lock.owner.userId,
		ownerDisplayName: lock.owner.displayName,
		expiresAt: lock.expiresAt.toISOString(),
		resource: lock.resource,
	};
}
