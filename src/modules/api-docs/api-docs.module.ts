import { Module } from '@nestjs/common';

import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { ApiDocsDocumentLoader } from './application/support/api-docs-document-loader';
import { GetApiDocsComponentUseCase } from './application/use-cases/get-api-docs-component.use-case';
import { GetApiDocsNavigationUseCase } from './application/use-cases/get-api-docs-navigation.use-case';
import { GetApiDocsOperationUseCase } from './application/use-cases/get-api-docs-operation.use-case';
import { GetApiDocsOverviewUseCase } from './application/use-cases/get-api-docs-overview.use-case';
import { GetApiDocsSchemaUseCase } from './application/use-cases/get-api-docs-schema.use-case';
import { GetApiDocsWebhookUseCase } from './application/use-cases/get-api-docs-webhook.use-case';
import { ListApiDocsComponentsByKindUseCase } from './application/use-cases/list-api-docs-components-by-kind.use-case';
import { ListApiDocsComponentsUseCase } from './application/use-cases/list-api-docs-components.use-case';
import { ListApiDocsSchemasUseCase } from './application/use-cases/list-api-docs-schemas.use-case';
import { ListApiDocsWebhooksUseCase } from './application/use-cases/list-api-docs-webhooks.use-case';
import { SearchApiDocsUseCase } from './application/use-cases/search-api-docs.use-case';
import { OpenApiDocsViewer } from './domain/openapi-docs-viewer.service';
import { ApiDocsController } from './presentation/api-docs.controller';

/** Read-only API documentation viewer module derived from the active OpenAPI document. */
@Module({
	imports: [
		AccessControlModule,
		ApiDocumentsPersistenceModule,
		IdentityModule,
		ProjectsPersistenceModule,
	],
	controllers: [ApiDocsController],
	providers: [
		ApiDocsDocumentLoader,
		OpenApiDocsViewer,
		GetApiDocsOverviewUseCase,
		GetApiDocsNavigationUseCase,
		GetApiDocsOperationUseCase,
		ListApiDocsSchemasUseCase,
		GetApiDocsSchemaUseCase,
		ListApiDocsComponentsUseCase,
		ListApiDocsComponentsByKindUseCase,
		GetApiDocsComponentUseCase,
		ListApiDocsWebhooksUseCase,
		GetApiDocsWebhookUseCase,
		SearchApiDocsUseCase,
	],
})
export class ApiDocsModule {}
