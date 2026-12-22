import { Inject, Injectable } from '@nestjs/common';

import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { InstanceAuthorizer } from '@/shared/application/types/instance-authorizer.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { ApplicationError } from '@/shared/application/application-error';
import { INSTANCE_AUTHORIZER } from '@/shared/application/tokens/instance-authorizer.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';

import type { NamespaceRepository } from '../types/namespace-repository.interface';

import { NAMESPACE_REPOSITORY } from '../tokens/namespaces.tokens';

export interface DeleteNamespaceCommand {
	readonly actor: AuthenticatedActor;
	readonly namespaceId: EntityId;
}

/** A namespace goes only when it is empty, so no project loses the access it inherited. */
@Injectable()
export class DeleteNamespaceUseCase implements UseCase<DeleteNamespaceCommand, void> {
	constructor(
		@Inject(INSTANCE_AUTHORIZER) private readonly instance: InstanceAuthorizer,
		@Inject(NAMESPACE_REPOSITORY) private readonly namespaces: NamespaceRepository,
		@Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
		@Inject(TRANSACTION_MANAGER) private readonly transactions: TransactionManager,
	) {}

	async execute(command: DeleteNamespaceCommand): Promise<void> {
		await this.instance.requireAdmin(command.actor);
		if (command.namespaceId === defaultNamespaceId) {
			throw new ApplicationError(
				'RESOURCE_CONFLICT',
				'The default namespace cannot be deleted.',
			);
		}

		await this.transactions.withTransaction(
			async () => {
				const namespace = await this.namespaces.findById(command.namespaceId);
				if (namespace === null) {
					throw new ApplicationError('RESOURCE_NOT_FOUND', 'Namespace was not found.');
				}
				if ((await this.namespaces.countProjects(namespace.id)) > 0) {
					throw new ApplicationError(
						'RESOURCE_CONFLICT',
						'Move or delete the projects in this namespace first.',
					);
				}
				await this.namespaces.delete(namespace.id);
				await this.audit.execute({
					projectId: null,
					action: 'namespace.deleted',
					actor: toAuditActor(command.actor),
					subject: { type: 'namespace', id: namespace.id },
					summary: `Deleted the namespace ${namespace.name}.`,
				});
			},
			{ label: 'namespace.delete' },
		);
	}
}
