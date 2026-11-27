import { Inject, Injectable } from '@nestjs/common';

import type { ProjectOwnerGranter } from '@/modules/access-control/application/types/project-owner-granter.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import { CLOCK } from '@/shared/application/tokens/clock.token';

import type { GrantProjectOwnerCommand } from '../types/grant-project-owner.command';
import type { ProjectMembershipRepository } from '../types/project-membership-repository.interface';

import { PROJECT_MEMBERSHIP_REPOSITORY } from '../tokens/access-control.tokens';

/**
 * Grants the first owner membership for a new project. Ownership creation is kept as a use-case so
 * the future durable implementation can run it in the same transaction as project creation.
 */
@Injectable()
export class GrantProjectOwnerUseCase
	implements ProjectOwnerGranter, UseCase<GrantProjectOwnerCommand, void>
{
	constructor(
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
	) {}

	async execute(command: GrantProjectOwnerCommand): Promise<void> {
		const existing = await this.memberships.findByProjectAndUser(
			command.projectId,
			command.ownerUserId,
		);
		if (existing !== null) return;

		await this.memberships.save(
			ProjectMembership.create({
				projectId: command.projectId,
				userId: command.ownerUserId,
				role: 'owner',
				createdAt: this.clock.now(),
			}),
		);
	}
}
