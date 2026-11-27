import { Module } from '@nestjs/common';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { PROJECT_OWNER_GRANTER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { AuditLogRecorderModule } from '@/modules/audit-log/audit-log-recorder.module';
import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { ProjectAudienceService } from './application/project-audience.service';
import { ProjectRoleService } from './application/project-role.service';
import { PROJECT_AUDIENCE } from './application/tokens/access-control.tokens';
import {
	PROJECT_GRANT_REPOSITORY,
	PROJECT_ROLE_RESOLVER,
} from './application/tokens/access-control.tokens';
import {
	MEMBER_DIRECTORY,
	PROJECT_MEMBERSHIP_REPOSITORY,
} from './application/tokens/access-control.tokens';
import { AuthorizeProjectActionUseCase } from './application/use-cases/authorize-project-action.use-case';
import { DeleteProjectMembershipUseCase } from './application/use-cases/delete-project-membership.use-case';
import { GetProjectAccessUseCase } from './application/use-cases/get-project-access.use-case';
import { GrantProjectOwnerUseCase } from './application/use-cases/grant-project-owner.use-case';
import { ListProjectMembershipsUseCase } from './application/use-cases/list-project-memberships.use-case';
import { ReplaceProjectAccessUseCase } from './application/use-cases/replace-project-access.use-case';
import { UpsertProjectMembershipUseCase } from './application/use-cases/upsert-project-membership.use-case';
import { SqlMemberDirectory } from './infrastructure/repositories/sql-member-directory.repository';
import { SqlProjectGrantRepository } from './infrastructure/repositories/sql-project-grant.repository';
import { SqlProjectMembershipRepository } from './infrastructure/repositories/sql-project-membership.repository';
import { ProjectAccessController } from './presentation/project-access.controller';
import { ProjectMembershipsController } from './presentation/project-memberships.controller';

/**
 * Access-control composition root. It binds a durable repository adapter while all feature
 * modules consume only authorization use-cases and membership ports.
 */
@Module({
	imports: [AuditLogRecorderModule, ClockModule, IdentityModule],
	controllers: [ProjectMembershipsController, ProjectAccessController],
	providers: [
		ProjectRoleService,
		ProjectAudienceService,
		{ provide: PROJECT_AUDIENCE, useExisting: ProjectAudienceService },
		GetProjectAccessUseCase,
		ReplaceProjectAccessUseCase,
		{ provide: PROJECT_ROLE_RESOLVER, useExisting: ProjectRoleService },
		{ provide: PROJECT_GRANT_REPOSITORY, useClass: SqlProjectGrantRepository },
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
	exports: [
		PROJECT_AUTHORIZER,
		PROJECT_OWNER_GRANTER,
		PROJECT_MEMBERSHIP_REPOSITORY,
		PROJECT_GRANT_REPOSITORY,
		PROJECT_ROLE_RESOLVER,
		PROJECT_AUDIENCE,
	],
})
export class AccessControlModule {}
