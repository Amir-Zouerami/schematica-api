import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { OpenApiCoreModule } from '../openapi-core/openapi-core.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { ReadApiMetadataUseCase } from './application/use-cases/read-api-metadata.use-case';
import { UpdateApiMetadataUseCase } from './application/use-cases/update-api-metadata.use-case';
import { OpenApiMetadataEditor } from './domain/openapi-metadata-editor.service';
import { ApiMetadataController } from './presentation/api-metadata.controller';
import { ApiSecurityRequirementsController } from './presentation/api-security-requirements.controller';
import { ApiSecuritySchemesController } from './presentation/api-security-schemes.controller';
import { ApiServersController } from './presentation/api-servers.controller';
import { ApiTagsController } from './presentation/api-tags.controller';

/** Document-level OpenAPI metadata editor module. */
@Module({
	imports: [
		AccessControlModule,
		ApiDocumentsPersistenceModule,
		AuditLogModule,
		ClockModule,
		IdentityModule,
		OpenApiCoreModule,
		ProjectsPersistenceModule,
	],
	controllers: [
		ApiMetadataController,
		ApiServersController,
		ApiSecuritySchemesController,
		ApiSecurityRequirementsController,
		ApiTagsController,
	],
	providers: [OpenApiMetadataEditor, ReadApiMetadataUseCase, UpdateApiMetadataUseCase],
})
export class ApiMetadataModule {}
