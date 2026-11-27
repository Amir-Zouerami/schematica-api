import { Module } from '@nestjs/common';

import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { AuditLogPersistenceModule } from '../audit-log/audit-log-persistence.module';
import { CommentsPersistenceModule } from '../comments/comments-persistence.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { GetOperationAuthorshipUseCase } from './application/use-cases/get-operation-authorship.use-case';
import { ListProjectActivityUseCase } from './application/use-cases/list-project-activity.use-case';
import { ProjectActivityController } from './presentation/project-activity.controller';

/** Project activity module for dashboard and editor timeline read models. */
@Module({
	imports: [
		AccessControlModule,
		AuditLogPersistenceModule,
		CommentsPersistenceModule,
		IdentityModule,
		ProjectsPersistenceModule,
	],
	controllers: [ProjectActivityController],
	providers: [GetOperationAuthorshipUseCase, ListProjectActivityUseCase],
})
export class ActivityModule {}
