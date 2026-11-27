import { Inject, Injectable } from '@nestjs/common';

import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { ApplicationError } from '@/shared/application/application-error';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ApiEnvironmentRepository } from '../types/api-environment-repository.interface';
import type { DeleteApiEnvironmentResult } from '../types/api-environment.result';
import type { DeleteApiEnvironmentCommand } from '../types/delete-api-environment.command';

import { toAuditActor } from '../support/audit-actor.mapper';
import { API_ENVIRONMENT_REPOSITORY } from '../tokens/api-environments.tokens';

/** Deletes one project environment after checking both membership and ownership of the environment. */
@Injectable()
export class DeleteApiEnvironmentUseCase implements UseCase<
	DeleteApiEnvironmentCommand,
	DeleteApiEnvironmentResult
> {
	constructor(
		private readonly authorize: AuthorizeProjectActionUseCase,
		@Inject(API_ENVIRONMENT_REPOSITORY)
		private readonly environments: ApiEnvironmentRepository,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		private readonly audit: RecordAuditEventUseCase,
	) {}

	async execute(command: DeleteApiEnvironmentCommand): Promise<DeleteApiEnvironmentResult> {
		await this.authorize.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'environment.manage',
		});
		return this.transactions.withTransaction(async () => {
			const environment = await this.environments.findById(command.environmentId);
			if (environment === null || environment.projectId !== command.projectId) {
				throw new ApplicationError('RESOURCE_NOT_FOUND', 'API environment was not found.');
			}
			const deleted = await this.environments.delete(command.environmentId);
			if (deleted) {
				await this.audit.execute({
					projectId: command.projectId,
					action: 'api_environment.deleted',
					actor: toAuditActor(command.actor),
					subject: { type: 'api_environment', id: command.environmentId },
					summary: `Deleted API environment ${environment.name}.`,
					metadata: { variableCount: environment.variables.length },
				});
			}
			return { deleted };
		});
	}
}
