import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { OpenApiCoreModule } from '../openapi-core/openapi-core.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { DeleteApiWebhookUseCase } from './application/use-cases/delete-api-webhook.use-case';
import { GetApiWebhookUseCase } from './application/use-cases/get-api-webhook.use-case';
import { ListApiWebhooksUseCase } from './application/use-cases/list-api-webhooks.use-case';
import { UpdateApiWebhookUseCase } from './application/use-cases/update-api-webhook.use-case';
import { OpenApiWebhookEditor } from './domain/openapi-webhook-editor.service';
import { ApiWebhooksController } from './presentation/api-webhooks.controller';

/** Webhook editor module for webhook-level OpenAPI fields shared by operations. */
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
	controllers: [ApiWebhooksController],
	providers: [
		OpenApiWebhookEditor,
		ListApiWebhooksUseCase,
		GetApiWebhookUseCase,
		UpdateApiWebhookUseCase,
		DeleteApiWebhookUseCase,
	],
})
export class ApiWebhooksModule {}
