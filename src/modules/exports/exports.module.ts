import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { ApiEnvironmentsPersistenceModule } from '../api-environments/api-environments-persistence.module';
import { AuditLogPersistenceModule } from '../audit-log/audit-log-persistence.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { DefaultExporterRegistry } from './application/registries/default-exporter-registry.service';
import {
	EXPORTER_REGISTRY,
	INSOMNIA_COLLECTION_EXPORTER,
	OPENAPI_JSON_EXPORTER,
	OPENAPI_YAML_EXPORTER,
	POSTMAN_COLLECTION_EXPORTER,
	REGISTERED_EXPORTERS,
} from './application/tokens/exports.tokens';
import { ExportProjectApiDocumentUseCase } from './application/use-cases/export-project-api-document.use-case';
import { GetExportArtifactUseCase } from './application/use-cases/get-export-artifact.use-case';
import { ListExportFormatsUseCase } from './application/use-cases/list-export-formats.use-case';
import { ListExportsUseCase } from './application/use-cases/list-exports.use-case';
import { ExportsPersistenceModule } from './exports-persistence.module';
import { InsomniaCollectionExporter } from './infrastructure/exporters/insomnia-collection.exporter';
import { OpenApiJsonExporter } from './infrastructure/exporters/openapi-json.exporter';
import { OpenApiYamlExporter } from './infrastructure/exporters/openapi-yaml.exporter';
import { PostmanCollectionExporter } from './infrastructure/exporters/postman-collection.exporter';
import { ExportsController } from './presentation/exports.controller';

/**
 * Export module composition root. It registers format plugins behind a registry so new exporters can
 * be added without changing controllers or current API document persistence.
 */
@Module({
	imports: [
		AccessControlModule,
		AuditLogPersistenceModule,
		ApiDocumentsPersistenceModule,
		ApiEnvironmentsPersistenceModule,
		ClockModule,
		IdentityModule,
		ExportsPersistenceModule,
		ProjectsPersistenceModule,
	],
	controllers: [ExportsController],
	providers: [
		ExportProjectApiDocumentUseCase,
		GetExportArtifactUseCase,
		ListExportFormatsUseCase,
		ListExportsUseCase,
		{ provide: OPENAPI_JSON_EXPORTER, useClass: OpenApiJsonExporter },
		{ provide: OPENAPI_YAML_EXPORTER, useClass: OpenApiYamlExporter },
		{ provide: POSTMAN_COLLECTION_EXPORTER, useClass: PostmanCollectionExporter },
		{ provide: INSOMNIA_COLLECTION_EXPORTER, useClass: InsomniaCollectionExporter },
		{
			provide: REGISTERED_EXPORTERS,
			useFactory: (
				openApiJsonExporter: OpenApiJsonExporter,
				openApiYamlExporter: OpenApiYamlExporter,
				postmanCollectionExporter: PostmanCollectionExporter,
				insomniaCollectionExporter: InsomniaCollectionExporter,
			) => [
				openApiJsonExporter,
				openApiYamlExporter,
				postmanCollectionExporter,
				insomniaCollectionExporter,
			],
			inject: [
				OPENAPI_JSON_EXPORTER,
				OPENAPI_YAML_EXPORTER,
				POSTMAN_COLLECTION_EXPORTER,
				INSOMNIA_COLLECTION_EXPORTER,
			],
		},
		{ provide: EXPORTER_REGISTRY, useClass: DefaultExporterRegistry },
	],
})
export class ExportsModule {}
