import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { OpenApiCoreModule } from '../openapi-core/openapi-core.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { ApiDocumentsPersistenceModule } from './api-documents-persistence.module';
import { GetApiDocumentRevisionUseCase } from './application/use-cases/get-api-document-revision.use-case';
import { GetApiDocumentValidationUseCase } from './application/use-cases/get-api-document-validation.use-case';
import { GetCurrentApiDocumentUseCase } from './application/use-cases/get-current-api-document.use-case';
import { ListApiDocumentRevisionsUseCase } from './application/use-cases/list-api-document-revisions.use-case';
import { ListApiOperationResponsesUseCase } from './application/use-cases/list-api-operation-responses.use-case';
import { RestoreApiDocumentRevisionUseCase } from './application/use-cases/restore-api-document-revision.use-case';
import { UpdateCurrentApiDocumentUseCase } from './application/use-cases/update-current-api-document.use-case';
import { OpenApiResponseExtractor } from './domain/openapi-response-extractor.service';
import { ApiDocumentsController } from './presentation/api-documents.controller';

/**
 * API document module owns active project OpenAPI state. Import modules can write to its repository
 * port, while viewer/editor modules can read and update through concurrency-safe use-cases.
 */
@Module({
	imports: [
		AccessControlModule,
		AuditLogModule,
		ClockModule,
		IdentityModule,
		ProjectsPersistenceModule,
		OpenApiCoreModule,
		ApiDocumentsPersistenceModule,
	],
	controllers: [ApiDocumentsController],
	providers: [
		GetCurrentApiDocumentUseCase,
		UpdateCurrentApiDocumentUseCase,
		ListApiOperationResponsesUseCase,
		ListApiDocumentRevisionsUseCase,
		GetApiDocumentRevisionUseCase,
		GetApiDocumentValidationUseCase,
		RestoreApiDocumentRevisionUseCase,
		OpenApiResponseExtractor,
	],
	exports: [ApiDocumentsPersistenceModule],
})
export class ApiDocumentsModule {}
