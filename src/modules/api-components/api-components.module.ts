import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { OpenApiCoreModule } from '../openapi-core/openapi-core.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { DeleteApiComponentExampleUseCase } from './application/use-cases/delete-api-component-example.use-case';
import { DeleteApiComponentObjectUseCase } from './application/use-cases/delete-api-component-object.use-case';
import { DeleteApiComponentSchemaPropertyUseCase } from './application/use-cases/delete-api-component-schema-property.use-case';
import { DeleteApiComponentSchemaUseCase } from './application/use-cases/delete-api-component-schema.use-case';
import { GetApiComponentExampleUseCase } from './application/use-cases/get-api-component-example.use-case';
import { GetApiComponentObjectUseCase } from './application/use-cases/get-api-component-object.use-case';
import { GetApiComponentSchemaUseCase } from './application/use-cases/get-api-component-schema.use-case';
import { ListApiComponentExamplesUseCase } from './application/use-cases/list-api-component-examples.use-case';
import { ListApiComponentObjectsUseCase } from './application/use-cases/list-api-component-objects.use-case';
import { ListApiComponentSchemasUseCase } from './application/use-cases/list-api-component-schemas.use-case';
import { UpsertApiComponentExampleUseCase } from './application/use-cases/upsert-api-component-example.use-case';
import { UpsertApiComponentObjectUseCase } from './application/use-cases/upsert-api-component-object.use-case';
import { UpsertApiComponentSchemaPropertyUseCase } from './application/use-cases/upsert-api-component-schema-property.use-case';
import { UpsertApiComponentSchemaUseCase } from './application/use-cases/upsert-api-component-schema.use-case';
import { OpenApiComponentExampleEditor } from './domain/openapi-component-example-editor.service';
import { OpenApiComponentObjectEditor } from './domain/openapi-component-object-editor.service';
import { OpenApiComponentSchemaEditor } from './domain/openapi-component-schema-editor.service';
import { ApiComponentExamplesController } from './presentation/api-component-examples.controller';
import { ApiComponentObjectsController } from './presentation/api-component-objects.controller';
import { ApiComponentsController } from './presentation/api-components.controller';

/** Component-schema editor module. It owns CRUD for reusable OpenAPI `components.schemas`. */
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
		ApiComponentsController,
		ApiComponentExamplesController,
		ApiComponentObjectsController,
	],
	providers: [
		OpenApiComponentSchemaEditor,
		OpenApiComponentExampleEditor,
		OpenApiComponentObjectEditor,
		ListApiComponentSchemasUseCase,
		GetApiComponentSchemaUseCase,
		UpsertApiComponentSchemaUseCase,
		DeleteApiComponentSchemaUseCase,
		UpsertApiComponentSchemaPropertyUseCase,
		DeleteApiComponentSchemaPropertyUseCase,
		ListApiComponentExamplesUseCase,
		GetApiComponentExampleUseCase,
		UpsertApiComponentExampleUseCase,
		DeleteApiComponentExampleUseCase,
		ListApiComponentObjectsUseCase,
		GetApiComponentObjectUseCase,
		UpsertApiComponentObjectUseCase,
		DeleteApiComponentObjectUseCase,
	],
})
export class ApiComponentsModule {}
