import { Module } from '@nestjs/common';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { PROJECT_OWNER_GRANTER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import {
	MEMBER_DIRECTORY,
	PROJECT_MEMBERSHIP_REPOSITORY,
} from './application/tokens/access-control.tokens';
import { AuthorizeProjectActionUseCase } from './application/use-cases/authorize-project-action.use-case';
import { DeleteProjectMembershipUseCase } from './application/use-cases/delete-project-membership.use-case';
import { GrantProjectOwnerUseCase } from './application/use-cases/grant-project-owner.use-case';
import { ListProjectMembershipsUseCase } from './application/use-cases/list-project-memberships.use-case';
import { UpsertProjectMembershipUseCase } from './application/use-cases/upsert-project-membership.use-case';
import { SqlMemberDirectory } from './infrastructure/repositories/sql-member-directory.repository';
import { SqlProjectMembershipRepository } from './infrastructure/repositories/sql-project-membership.repository';
import { ProjectMembershipsController } from './presentation/project-memberships.controller';

/**
 * Access-control composition root. It binds a durable repository adapter while all feature
 * modules consume only authorization use-cases and membership ports.
 */
@Module({
	imports: [ClockModule, IdentityModule],
	controllers: [ProjectMembershipsController],
	providers: [
		{ provide: PROJECT_OWNER_GRANTER, useExisting: GrantProjectOwnerUseCase },
		{ provide: PROJECT_AUTHORIZER, useExisting: AuthorizeProjectActionUseCase },
		AuthorizeProjectActionUseCase,
		GrantProjectOwnerUseCase,
		ListProjectMembershipsUseCase,
		UpsertProjectMembershipUseCase,
		DeleteProjectMembershipUseCase,
		{ provide: MEMBER_DIRECTORY, useClass: SqlMemberDirectory },
		{
			provide: PROJECT_MEMBERSHIP_REPOSITORY,
			useClass: SqlProjectMembershipRepository,
		},
	],
	exports: [PROJECT_AUTHORIZER, PROJECT_OWNER_GRANTER, PROJECT_MEMBERSHIP_REPOSITORY],
})
export class AccessControlModule {}
