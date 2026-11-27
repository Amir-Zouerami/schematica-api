import { Module } from '@nestjs/common';

import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { ListMockRoutesUseCase } from './application/use-cases/list-mock-routes.use-case';
import { ResolveMockResponseUseCase } from './application/use-cases/resolve-mock-response.use-case';
import { OpenApiMockResolver } from './domain/openapi-mock-resolver.service';
import { ApiMockController } from './presentation/api-mock.controller';

/** Local mock responder generated from the active OpenAPI document. */
@Module({
	imports: [
		AccessControlModule,
		ApiDocumentsPersistenceModule,
		IdentityModule,
		ProjectsPersistenceModule,
	],
	controllers: [ApiMockController],
	providers: [OpenApiMockResolver, ListMockRoutesUseCase, ResolveMockResponseUseCase],
})
export class ApiMockModule {}
