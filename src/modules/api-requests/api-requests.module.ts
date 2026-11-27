import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { OpenApiCoreModule } from '../openapi-core/openapi-core.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { DeleteApiParameterContentUseCase } from './application/use-cases/delete-api-parameter-content.use-case';
import { DeleteApiParameterExampleUseCase } from './application/use-cases/delete-api-parameter-example.use-case';
import { DeleteApiParameterUseCase } from './application/use-cases/delete-api-parameter.use-case';
import { DeleteApiRequestBodyContentUseCase } from './application/use-cases/delete-api-request-body-content.use-case';
import { DeleteApiRequestBodyExampleUseCase } from './application/use-cases/delete-api-request-body-example.use-case';
import { DeleteApiRequestBodyUseCase } from './application/use-cases/delete-api-request-body.use-case';
import { DeleteApiRequestEncodingUseCase } from './application/use-cases/delete-api-request-encoding.use-case';
import { GetApiParameterContentUseCase } from './application/use-cases/get-api-parameter-content.use-case';
import { GetApiParameterExampleUseCase } from './application/use-cases/get-api-parameter-example.use-case';
import { GetApiRequestEncodingUseCase } from './application/use-cases/get-api-request-encoding.use-case';
import { GetApiRequestUseCase } from './application/use-cases/get-api-request.use-case';
import { ListApiParameterContentUseCase } from './application/use-cases/list-api-parameter-content.use-case';
import { ListApiParameterExamplesUseCase } from './application/use-cases/list-api-parameter-examples.use-case';
import { ListApiRequestEncodingsUseCase } from './application/use-cases/list-api-request-encodings.use-case';
import { UpsertApiParameterContentUseCase } from './application/use-cases/upsert-api-parameter-content.use-case';
import { UpsertApiParameterExampleUseCase } from './application/use-cases/upsert-api-parameter-example.use-case';
import { UpsertApiParameterUseCase } from './application/use-cases/upsert-api-parameter.use-case';
import { UpsertApiRequestBodyContentUseCase } from './application/use-cases/upsert-api-request-body-content.use-case';
import { UpsertApiRequestBodyExampleUseCase } from './application/use-cases/upsert-api-request-body-example.use-case';
import { UpsertApiRequestBodyUseCase } from './application/use-cases/upsert-api-request-body.use-case';
import { UpsertApiRequestEncodingUseCase } from './application/use-cases/upsert-api-request-encoding.use-case';
import { OpenApiRequestEditor } from './domain/openapi-request-editor.service';
import { ApiRequestsController } from './presentation/api-requests.controller';

/** Request-side OpenAPI editor module. It owns operation parameters and requestBody mutations. */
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
	controllers: [ApiRequestsController],
	providers: [
		OpenApiRequestEditor,
		GetApiRequestUseCase,
		UpsertApiParameterUseCase,
		DeleteApiParameterUseCase,
		ListApiParameterExamplesUseCase,
		GetApiParameterExampleUseCase,
		UpsertApiParameterExampleUseCase,
		DeleteApiParameterExampleUseCase,
		ListApiParameterContentUseCase,
		GetApiParameterContentUseCase,
		UpsertApiParameterContentUseCase,
		DeleteApiParameterContentUseCase,
		UpsertApiRequestBodyUseCase,
		DeleteApiRequestBodyUseCase,
		UpsertApiRequestBodyContentUseCase,
		DeleteApiRequestBodyContentUseCase,
		ListApiRequestEncodingsUseCase,
		GetApiRequestEncodingUseCase,
		UpsertApiRequestEncodingUseCase,
		DeleteApiRequestEncodingUseCase,
		UpsertApiRequestBodyExampleUseCase,
		DeleteApiRequestBodyExampleUseCase,
	],
})
export class ApiRequestsModule {}
