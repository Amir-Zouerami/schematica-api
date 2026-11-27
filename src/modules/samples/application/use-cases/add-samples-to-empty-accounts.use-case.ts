import { Inject, Injectable } from '@nestjs/common';

import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import type { AccountDirectory } from '@/shared/application/types/account-directory.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_MEMBERSHIP_REPOSITORY } from '@/modules/access-control/application/tokens/access-control.tokens';
import { ACCOUNT_DIRECTORY } from '@/shared/application/tokens/account-directory.token';

import { AddSampleProjectsUseCase } from './add-sample-projects.use-case';

/** Gives the samples to accounts that predate them. Accounts that have any project are left alone. */
@Injectable()
export class AddSamplesToEmptyAccountsUseCase implements UseCase<void, { accounts: number }> {
	constructor(
		@Inject(ACCOUNT_DIRECTORY)
		private readonly auth: AccountDirectory,
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
		private readonly addSampleProjects: AddSampleProjectsUseCase,
	) {}

	async execute(): Promise<{ accounts: number }> {
		let accounts = 0;
		for (const user of await this.auth.listUsers()) {
			if (user.status !== 'active') continue;
			if ((await this.memberships.listProjectIdsByUser(user.id)).length > 0) continue;

			await this.addSampleProjects.execute({
				userId: user.id,
				displayName: user.displayName,
				email: user.email,
				systemRole: user.systemRole,
				source: 'local-session',
			});
			accounts += 1;
		}
		return { accounts };
	}
}
