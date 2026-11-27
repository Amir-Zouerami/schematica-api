import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { apiEnvironmentEtag } from '@/modules/api-environments/domain/api-environment-etag';
import { resolveVariableValues } from '@/modules/api-environments/domain/resolve-variable-values';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ApiEnvironmentRepository } from '../types/api-environment-repository.interface';
import type { ApiEnvironmentResult } from '../types/api-environment.result';
import type { UpdateApiEnvironmentCommand } from '../types/update-api-environment.command';

import { API_ENVIRONMENT_REPOSITORY } from '../tokens/api-environments.tokens';

/** Replaces an environment's editable fields while enforcing project/name uniqueness. */
@Injectable()
export class UpdateApiEnvironmentUseCase implements UseCase<
	UpdateApiEnvironmentCommand,
	ApiEnvironmentResult
> {
	constructor(
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorize: ProjectAuthorizer,
		@Inject(API_ENVIRONMENT_REPOSITORY)
		private readonly environments: ApiEnvironmentRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
	) {}

	async execute(command: UpdateApiEnvironmentCommand): Promise<ApiEnvironmentResult> {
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
			if (apiEnvironmentEtag(environment.toState().updatedAt) !== command.expectedEtag) {
				throw new ApplicationError(
					'PRECONDITION_FAILED',
					'The environment changed since it was loaded.',
				);
			}
			const duplicate = await this.environments.findByProjectAndName(
				command.projectId,
				command.name,
			);
			if (duplicate !== null && duplicate.id !== command.environmentId) {
				throw new ApplicationError(
					'RESOURCE_CONFLICT',
					'An environment with this name already exists.',
				);
			}
			const { variables, ...changes } = command;
			const updated = environment.update(
				{
					...changes,
					...(variables === undefined
						? {}
						: {
								variables: resolveVariableValues(
									variables,
									environment.toState().variables,
								),
							}),
				},
				this.clock.now(),
			);
			await this.environments.save(updated);
			await this.audit.execute({
				projectId: command.projectId,
				action: 'api_environment.updated',
				actor: toAuditActor(command.actor),
				subject: { type: 'api_environment', id: updated.id },
				summary: `Updated API environment ${updated.name}.`,
				metadata: { variableCount: updated.variables.length },
			});
			return { environment: updated.toState() };
		});
	}
}
