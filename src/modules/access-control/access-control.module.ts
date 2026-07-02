import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';
import { PROJECT_MEMBERSHIP_REPOSITORY } from './application/tokens/access-control.tokens';
import { AuthorizeProjectActionUseCase } from './application/use-cases/authorize-project-action.use-case';
import { DeleteProjectMembershipUseCase } from './application/use-cases/delete-project-membership.use-case';
import { GrantProjectOwnerUseCase } from './application/use-cases/grant-project-owner.use-case';
import { ListProjectMembershipsUseCase } from './application/use-cases/list-project-memberships.use-case';
import { UpsertProjectMembershipUseCase } from './application/use-cases/upsert-project-membership.use-case';
import { JsonFileProjectMembershipRepository } from './infrastructure/repositories/json-file-project-membership.repository';
import { ProjectMembershipsController } from './presentation/project-memberships.controller';

/**
 * Access-control composition root. It binds a durable repository adapter while all feature
 * modules consume only authorization use-cases and membership ports.
 */
@Module({
	imports: [ClockModule, IdentityModule],
	controllers: [ProjectMembershipsController],
	providers: [
		AuthorizeProjectActionUseCase,
		GrantProjectOwnerUseCase,
		ListProjectMembershipsUseCase,
		UpsertProjectMembershipUseCase,
		DeleteProjectMembershipUseCase,
		{
			provide: PROJECT_MEMBERSHIP_REPOSITORY,
			useClass: JsonFileProjectMembershipRepository,
		},
	],
	exports: [
		AuthorizeProjectActionUseCase,
		GrantProjectOwnerUseCase,
		PROJECT_MEMBERSHIP_REPOSITORY,
	],
})
export class AccessControlModule {}
