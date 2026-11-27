import { Module } from '@nestjs/common';

import { CommentsRetargetingModule } from '@/modules/comments/comments-retargeting.module';
import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { OpenApiCoreModule } from '../openapi-core/openapi-core.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { CreateApiOperationUseCase } from './application/use-cases/create-api-operation.use-case';
import { DeleteApiOperationCallbackUseCase } from './application/use-cases/delete-api-operation-callback.use-case';
import { DeleteApiOperationSecurityRequirementUseCase } from './application/use-cases/delete-api-operation-security-requirement.use-case';
import { DeleteApiOperationServerUseCase } from './application/use-cases/delete-api-operation-server.use-case';
import { DeleteApiOperationUseCase } from './application/use-cases/delete-api-operation.use-case';
import { DuplicateApiOperationUseCase } from './application/use-cases/duplicate-api-operation.use-case';
import { GetApiOperationCallbackUseCase } from './application/use-cases/get-api-operation-callback.use-case';
import { GetApiOperationSecurityRequirementUseCase } from './application/use-cases/get-api-operation-security-requirement.use-case';
import { GetApiOperationServerUseCase } from './application/use-cases/get-api-operation-server.use-case';
import { GetApiOperationUseCase } from './application/use-cases/get-api-operation.use-case';
import { ListApiOperationCallbacksUseCase } from './application/use-cases/list-api-operation-callbacks.use-case';
import { ListApiOperationSecurityRequirementsUseCase } from './application/use-cases/list-api-operation-security-requirements.use-case';
import { ListApiOperationServersUseCase } from './application/use-cases/list-api-operation-servers.use-case';
import { ListApiOperationsUseCase } from './application/use-cases/list-api-operations.use-case';
import { MoveApiOperationUseCase } from './application/use-cases/move-api-operation.use-case';
import { UpdateApiOperationUseCase } from './application/use-cases/update-api-operation.use-case';
import { UpsertApiOperationCallbackUseCase } from './application/use-cases/upsert-api-operation-callback.use-case';
import { UpsertApiOperationSecurityRequirementUseCase } from './application/use-cases/upsert-api-operation-security-requirement.use-case';
import { UpsertApiOperationServerUseCase } from './application/use-cases/upsert-api-operation-server.use-case';
import { OpenApiOperationEditor } from './domain/openapi-operation-editor.service';
import { ApiOperationCallbacksController } from './presentation/api-operation-callbacks.controller';
import { ApiOperationSecurityRequirementsController } from './presentation/api-operation-security-requirements.controller';
import { ApiOperationServersController } from './presentation/api-operation-servers.controller';
import { ApiOperationsController } from './presentation/api-operations.controller';

/**
 * API operation editor module. It mutates operations inside the active OpenAPI document while keeping
 * authorization, concurrency, validation, and audit behavior outside the HTTP controller.
 */
@Module({
	imports: [
		AccessControlModule,
		ClockModule,
		ApiDocumentsPersistenceModule,
		AuditLogModule,
		CommentsRetargetingModule,
		IdentityModule,
		OpenApiCoreModule,
		ProjectsPersistenceModule,
	],
	controllers: [
		ApiOperationsController,
		ApiOperationCallbacksController,
		ApiOperationSecurityRequirementsController,
		ApiOperationServersController,
	],
	providers: [
		OpenApiOperationEditor,
		ListApiOperationsUseCase,
		GetApiOperationUseCase,
		CreateApiOperationUseCase,
		UpdateApiOperationUseCase,
		DuplicateApiOperationUseCase,
		MoveApiOperationUseCase,
		DeleteApiOperationUseCase,
		DeleteApiOperationCallbackUseCase,
		UpsertApiOperationCallbackUseCase,
		GetApiOperationCallbackUseCase,
		ListApiOperationCallbacksUseCase,
		DeleteApiOperationSecurityRequirementUseCase,
		DeleteApiOperationServerUseCase,
		GetApiOperationSecurityRequirementUseCase,
		GetApiOperationServerUseCase,
		ListApiOperationSecurityRequirementsUseCase,
		ListApiOperationServersUseCase,
		UpsertApiOperationSecurityRequirementUseCase,
		UpsertApiOperationServerUseCase,
	],
})
export class ApiOperationsModule {}
