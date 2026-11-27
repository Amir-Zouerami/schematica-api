import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { OpenApiCoreModule } from '../openapi-core/openapi-core.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { CreateApiResponseUseCase } from './application/use-cases/create-api-response.use-case';
import { DeleteApiResponseContentUseCase } from './application/use-cases/delete-api-response-content.use-case';
import { DeleteApiResponseExampleUseCase } from './application/use-cases/delete-api-response-example.use-case';
import { DeleteApiResponseObjectUseCase } from './application/use-cases/delete-api-response-object.use-case';
import { DeleteApiResponseUseCase } from './application/use-cases/delete-api-response.use-case';
import { GetApiResponseObjectUseCase } from './application/use-cases/get-api-response-object.use-case';
import { ListApiResponseObjectsUseCase } from './application/use-cases/list-api-response-objects.use-case';
import { ListApiResponsesUseCase } from './application/use-cases/list-api-responses.use-case';
import { UpdateApiResponseUseCase } from './application/use-cases/update-api-response.use-case';
import { UpsertApiResponseContentUseCase } from './application/use-cases/upsert-api-response-content.use-case';
import { UpsertApiResponseExampleUseCase } from './application/use-cases/upsert-api-response-example.use-case';
import { UpsertApiResponseObjectUseCase } from './application/use-cases/upsert-api-response-object.use-case';
import { OpenApiResponseEditor } from './domain/openapi-response-editor.service';
import { ApiResponsesController } from './presentation/api-responses.controller';

/**
 * Operation-response editor module. It mutates response objects and nested named examples without
 * flattening OpenAPI's status-code/media-type/example hierarchy.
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
	],
	controllers: [ApiResponsesController],
	providers: [
		OpenApiResponseEditor,
		ListApiResponsesUseCase,
		CreateApiResponseUseCase,
		UpdateApiResponseUseCase,
		DeleteApiResponseUseCase,
		UpsertApiResponseContentUseCase,
		DeleteApiResponseContentUseCase,
		UpsertApiResponseExampleUseCase,
		DeleteApiResponseExampleUseCase,
		ListApiResponseObjectsUseCase,
		GetApiResponseObjectUseCase,
		UpsertApiResponseObjectUseCase,
		DeleteApiResponseObjectUseCase,
	],
})
export class ApiResponsesModule {}
