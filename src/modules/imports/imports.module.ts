import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { OpenApiCoreModule } from '../openapi-core/openapi-core.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { GetImportDiffUseCase } from './application/use-cases/get-import-diff.use-case';
import { GetImportJobUseCase } from './application/use-cases/get-import-job.use-case';
import { ListImportFormatsUseCase } from './application/use-cases/list-import-formats.use-case';
import { ListImportsUseCase } from './application/use-cases/list-imports.use-case';
import { ImportsApplicationModule } from './imports-application.module';
import { ImportsPersistenceModule } from './imports-persistence.module';
import { ImportsController } from './presentation/imports.controller';

/**
 * Import module composition root. It wires plugin adapters and temporary repositories while keeping
 * import use-cases independent from HTTP, OpenAPI parser internals, and future database choices.
 */
@Module({
	imports: [
		AccessControlModule,
		ApiDocumentsPersistenceModule,
		AuditLogModule,
		ClockModule,
		IdentityModule,
		OpenApiCoreModule,
		ProjectsPersistenceModule,
		ImportsPersistenceModule,
		ImportsApplicationModule,
	],
	controllers: [ImportsController],
	providers: [
		ListImportsUseCase,
		ListImportFormatsUseCase,
		GetImportDiffUseCase,
		GetImportJobUseCase,
	],
})
export class ImportsModule {}
