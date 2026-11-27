import { Inject, Injectable } from '@nestjs/common';

import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { ApiEnvironment } from '@/modules/api-environments/domain/api-environment.entity';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ApiEnvironmentRepository } from '../types/api-environment-repository.interface';
import type { ApiEnvironmentResult } from '../types/api-environment.result';
import type { CreateApiEnvironmentCommand } from '../types/create-api-environment.command';

import { toAuditActor } from '../support/audit-actor.mapper';
import { API_ENVIRONMENT_REPOSITORY } from '../tokens/api-environments.tokens';

/** Creates a named project environment and records an audit event for future collaboration history. */
@Injectable()
export class CreateApiEnvironmentUseCase implements UseCase<
	CreateApiEnvironmentCommand,
	ApiEnvironmentResult
> {
	constructor(
		private readonly authorize: AuthorizeProjectActionUseCase,
		@Inject(API_ENVIRONMENT_REPOSITORY)
		private readonly environments: ApiEnvironmentRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		private readonly audit: RecordAuditEventUseCase,
	) {}

	async execute(command: CreateApiEnvironmentCommand): Promise<ApiEnvironmentResult> {
		await this.authorize.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'environment.manage',
		});
		return this.transactions.withTransaction(async () => {
			const existing = await this.environments.findByProjectAndName(
				command.projectId,
				command.name,
			);
			if (existing !== null) {
				throw new ApplicationError(
					'RESOURCE_CONFLICT',
					'An environment with this name already exists.',
				);
			}
			const environment = ApiEnvironment.create(command.projectId, command, this.clock.now());
			await this.environments.save(environment);
			await this.audit.execute({
				projectId: command.projectId,
				action: 'api_environment.created',
				actor: toAuditActor(command.actor),
				subject: { type: 'api_environment', id: environment.id },
				summary: `Created API environment ${environment.name}.`,
				metadata: { variableCount: environment.variables.length },
			});
			return { environment: environment.toState() };
		});
	}
}
