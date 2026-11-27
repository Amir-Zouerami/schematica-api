import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { ApplicationError } from '@/shared/application/application-error';

import type { ApiEnvironmentRepository } from '../types/api-environment-repository.interface';
import type { ApiEnvironmentResult } from '../types/api-environment.result';
import type { GetApiEnvironmentQuery } from '../types/get-api-environment.query';

import { API_ENVIRONMENT_REPOSITORY } from '../tokens/api-environments.tokens';

/** Reads one environment and verifies it belongs to the requested project. */
@Injectable()
export class GetApiEnvironmentUseCase implements UseCase<
	GetApiEnvironmentQuery,
	ApiEnvironmentResult
> {
	constructor(
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorize: ProjectAuthorizer,
		@Inject(API_ENVIRONMENT_REPOSITORY)
		private readonly environments: ApiEnvironmentRepository,
	) {}

	async execute(query: GetApiEnvironmentQuery): Promise<ApiEnvironmentResult> {
		await this.authorize.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'environment.read',
		});
		const environment = await this.environments.findById(query.environmentId);
		if (environment === null || environment.projectId !== query.projectId) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'API environment was not found.');
		}
		return { environment: environment.toState() };
	}
}
