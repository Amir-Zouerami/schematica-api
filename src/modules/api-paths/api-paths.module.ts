import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { OpenApiCoreModule } from '../openapi-core/openapi-core.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { DeleteApiPathItemUseCase } from './application/use-cases/delete-api-path-item.use-case';
import { GetApiPathItemUseCase } from './application/use-cases/get-api-path-item.use-case';
import { ListApiPathItemsUseCase } from './application/use-cases/list-api-path-items.use-case';
import { UpdateApiPathItemUseCase } from './application/use-cases/update-api-path-item.use-case';
import { OpenApiPathItemEditor } from './domain/openapi-path-item-editor.service';
import { ApiPathsController } from './presentation/api-paths.controller';

/** Path item editor module for path-level OpenAPI fields shared by operations. */
@Module({
	imports: [
		AccessControlModule,
		ClockModule,
		ApiDocumentsPersistenceModule,
		AuditLogModule,
		IdentityModule,
		OpenApiCoreModule,
		ProjectsPersistenceModule,
	],
	controllers: [ApiPathsController],
	providers: [
		OpenApiPathItemEditor,
		ListApiPathItemsUseCase,
		GetApiPathItemUseCase,
		UpdateApiPathItemUseCase,
		DeleteApiPathItemUseCase,
	],
})
export class ApiPathsModule {}
