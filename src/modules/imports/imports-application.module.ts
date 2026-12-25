import { Module } from '@nestjs/common';

import { IMPORT_PREVIEWER } from '@/modules/imports/application/tokens/imports.tokens';
import { IMPORT_APPLIER } from '@/modules/imports/application/tokens/imports.tokens';
import { ClockModule } from '@/platform/clock/clock.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { ApiEnvironmentsApplicationModule } from '../api-environments/api-environments-application.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { OpenApiCoreModule } from '../openapi-core/openapi-core.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { DefaultImporterRegistry } from './application/registries/default-importer-registry.service';
import {
	CURL_IMPORTER,
	IMPORTER_REGISTRY,
	INSOMNIA_COLLECTION_IMPORTER,
	OPENAPI_JSON_IMPORTER,
	OPENAPI_YAML_IMPORTER,
	POSTMAN_COLLECTION_IMPORTER,
	REGISTERED_IMPORTERS,
	TAPA_ARCHIVE_IMPORTER,
} from './application/tokens/imports.tokens';
import { ApplyImportUseCase } from './application/use-cases/apply-import.use-case';
import { PreviewImportUseCase } from './application/use-cases/preview-import.use-case';
import { OpenApiImportDiffService } from './domain/services/openapi-import-diff.service';
import { OpenApiImportMergeService } from './domain/services/openapi-import-merge.service';
import { ImportsPersistenceModule } from './imports-persistence.module';
import { CurlImporter } from './infrastructure/importers/curl.importer';
import { InsomniaCollectionImporter } from './infrastructure/importers/insomnia-collection.importer';
import { OpenApiJsonImporter } from './infrastructure/importers/openapi-json.importer';
import { OpenApiYamlImporter } from './infrastructure/importers/openapi-yaml.importer';
import { PostmanCollectionImporter } from './infrastructure/importers/postman-collection.importer';
import { TapaArchiveImporter } from './infrastructure/importers/tapa-archive.importer';

/** The preview and apply pipeline with its importers, usable without the import routes. */
@Module({
	imports: [
		AccessControlModule,
		ApiDocumentsPersistenceModule,
		ApiEnvironmentsApplicationModule,
		AuditLogModule,
		ClockModule,
		OpenApiCoreModule,
		ProjectsPersistenceModule,
		ImportsPersistenceModule,
	],
	providers: [
		{ provide: IMPORT_APPLIER, useExisting: ApplyImportUseCase },
		{ provide: IMPORT_PREVIEWER, useExisting: PreviewImportUseCase },
		PreviewImportUseCase,
		ApplyImportUseCase,
		OpenApiImportDiffService,
		OpenApiImportMergeService,
		{ provide: OPENAPI_JSON_IMPORTER, useClass: OpenApiJsonImporter },
		{ provide: OPENAPI_YAML_IMPORTER, useClass: OpenApiYamlImporter },
		{ provide: CURL_IMPORTER, useClass: CurlImporter },
		{ provide: POSTMAN_COLLECTION_IMPORTER, useClass: PostmanCollectionImporter },
		{ provide: INSOMNIA_COLLECTION_IMPORTER, useClass: InsomniaCollectionImporter },
		{ provide: TAPA_ARCHIVE_IMPORTER, useClass: TapaArchiveImporter },
		{
			provide: REGISTERED_IMPORTERS,
			useFactory: (
				openApiJsonImporter: OpenApiJsonImporter,
				openApiYamlImporter: OpenApiYamlImporter,
				curlImporter: CurlImporter,
				postmanCollectionImporter: PostmanCollectionImporter,
				insomniaCollectionImporter: InsomniaCollectionImporter,
				tapaArchiveImporter: TapaArchiveImporter,
			) => [
				openApiJsonImporter,
				openApiYamlImporter,
				curlImporter,
				postmanCollectionImporter,
				insomniaCollectionImporter,
				tapaArchiveImporter,
			],
			inject: [
				OPENAPI_JSON_IMPORTER,
				OPENAPI_YAML_IMPORTER,
				CURL_IMPORTER,
				POSTMAN_COLLECTION_IMPORTER,
				INSOMNIA_COLLECTION_IMPORTER,
				TAPA_ARCHIVE_IMPORTER,
			],
		},
		{ provide: IMPORTER_REGISTRY, useClass: DefaultImporterRegistry },
	],
	exports: [
		IMPORT_PREVIEWER,
		IMPORT_APPLIER,
		OpenApiImportDiffService,
		IMPORTER_REGISTRY,
		ApplyImportUseCase,
		PreviewImportUseCase,
	],
})
export class ImportsApplicationModule {}
