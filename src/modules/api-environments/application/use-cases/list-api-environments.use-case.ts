import { Inject, Injectable } from '@nestjs/common';

import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';

import type { ApiEnvironmentRepository } from '../types/api-environment-repository.interface';
import type { ApiEnvironmentListResult } from '../types/api-environment.result';
import type { ListApiEnvironmentsQuery } from '../types/list-api-environments.query';

import { API_ENVIRONMENT_REPOSITORY } from '../tokens/api-environments.tokens';

/** Lists project environments after central project authorization. */
@Injectable()
export class ListApiEnvironmentsUseCase implements UseCase<
	ListApiEnvironmentsQuery,
	ApiEnvironmentListResult
> {
	constructor(
		private readonly authorize: AuthorizeProjectActionUseCase,
		@Inject(API_ENVIRONMENT_REPOSITORY)
		private readonly environments: ApiEnvironmentRepository,
	) {}

	async execute(query: ListApiEnvironmentsQuery): Promise<ApiEnvironmentListResult> {
		await this.authorize.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'environment.read',
		});
		const items = await this.environments.listByProject(query.projectId);
		return { items: items.map((environment) => environment.toState()) };
	}
}
