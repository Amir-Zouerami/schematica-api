import { Inject, Injectable } from '@nestjs/common';

import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { NamespaceChange } from '@/modules/namespaces/domain/namespace.entity';
import type { NamespaceState } from '@/modules/namespaces/domain/types/namespace-state.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { InstanceAuthorizer } from '@/shared/application/types/instance-authorizer.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { namespaceNameTaken } from '@/modules/namespaces/application/errors/namespace-errors';
import { namespaceEtag } from '@/modules/namespaces/domain/namespace-etag';
import { Namespace } from '@/modules/namespaces/domain/namespace.entity';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { INSTANCE_AUTHORIZER } from '@/shared/application/tokens/instance-authorizer.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { NamespaceRepository } from '../types/namespace-repository.interface';

import { NAMESPACE_REPOSITORY } from '../tokens/namespaces.tokens';

export interface SaveNamespaceCommand extends NamespaceChange {
	readonly actor: AuthenticatedActor;
	/** Absent to create a namespace. */
	readonly namespaceId?: EntityId;
	/** The version being edited. Required with `namespaceId`. */
	readonly expectedEtag?: string;
}

/** Creates a namespace or changes it, including who holds which role in it. Administrators only. */
@Injectable()
export class SaveNamespaceUseCase implements UseCase<SaveNamespaceCommand, NamespaceState> {
	constructor(
		@Inject(INSTANCE_AUTHORIZER) private readonly instance: InstanceAuthorizer,
		@Inject(NAMESPACE_REPOSITORY) private readonly namespaces: NamespaceRepository,
		@Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
		@Inject(CLOCK) private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER) private readonly transactions: TransactionManager,
	) {}

	async execute(command: SaveNamespaceCommand): Promise<NamespaceState> {
		await this.instance.requireAdmin(command.actor);

		return this.transactions.withTransaction(
			async () => {
				const namespace = await this.build(command);
				const sameName = await this.namespaces.findByName(namespace.name);
				if (sameName !== null && sameName.id !== namespace.id) {
					throw namespaceNameTaken(namespace.name);
				}
				await this.namespaces.save(namespace);
				const state = namespace.toState();
				const created = command.namespaceId === undefined;
				await this.audit.execute({
					projectId: null,
					action: created ? 'namespace.created' : 'namespace.updated',
					actor: toAuditActor(command.actor),
					subject: { type: 'namespace', id: namespace.id },
					summary: `${created ? 'Created' : 'Updated'} the namespace ${namespace.name}.`,
					metadata: { memberCount: state.members.length, teamCount: state.teams.length },
				});
				return state;
			},
			{ label: 'namespace.save' },
		);
	}

	private async build(command: SaveNamespaceCommand): Promise<Namespace> {
		const now = this.clock.now();
		const { actor: _actor, namespaceId, expectedEtag, ...change } = command;
		if (namespaceId === undefined) {
			return Namespace.create({ ...change, name: change.name ?? '', now });
		}
		const current = await this.namespaces.findById(namespaceId);
		if (current === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Namespace was not found.');
		}
		if (namespaceEtag(current.toState().updatedAt) !== expectedEtag) {
			throw new ApplicationError(
				'PRECONDITION_FAILED',
				'The namespace changed since it was loaded.',
			);
		}
		return current.change(change, now);
	}
}
