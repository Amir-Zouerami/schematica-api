import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';
import { AccessControlModule } from '../access-control/access-control.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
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
} from './application/tokens/imports.tokens';
import { ApplyImportUseCase } from './application/use-cases/apply-import.use-case';
import { GetImportDiffUseCase } from './application/use-cases/get-import-diff.use-case';
import { GetImportJobUseCase } from './application/use-cases/get-import-job.use-case';
import { ListImportFormatsUseCase } from './application/use-cases/list-import-formats.use-case';
import { ListImportsUseCase } from './application/use-cases/list-imports.use-case';
import { PreviewImportUseCase } from './application/use-cases/preview-import.use-case';
import { OpenApiImportDiffService } from './domain/services/openapi-import-diff.service';
import { OpenApiImportMergeService } from './domain/services/openapi-import-merge.service';
import { CurlImporter } from './infrastructure/importers/curl.importer';
import { InsomniaCollectionImporter } from './infrastructure/importers/insomnia-collection.importer';
import { OpenApiJsonImporter } from './infrastructure/importers/openapi-json.importer';
import { OpenApiYamlImporter } from './infrastructure/importers/openapi-yaml.importer';
import { PostmanCollectionImporter } from './infrastructure/importers/postman-collection.importer';
import { ImportsController } from './presentation/imports.controller';
import { ImportsPersistenceModule } from './imports-persistence.module';

/**
 * Import module composition root. It wires plugin adapters and temporary repositories while keeping
 * import use-cases independent from HTTP, OpenAPI parser internals, and future database choices.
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
		ImportsPersistenceModule,
	],
	controllers: [ImportsController],
	providers: [
		ListImportsUseCase,
		ListImportFormatsUseCase,
		PreviewImportUseCase,
		GetImportDiffUseCase,
		GetImportJobUseCase,
		ApplyImportUseCase,
		OpenApiImportDiffService,
		OpenApiImportMergeService,
		{ provide: OPENAPI_JSON_IMPORTER, useClass: OpenApiJsonImporter },
		{ provide: OPENAPI_YAML_IMPORTER, useClass: OpenApiYamlImporter },
		{ provide: CURL_IMPORTER, useClass: CurlImporter },
		{ provide: POSTMAN_COLLECTION_IMPORTER, useClass: PostmanCollectionImporter },
		{ provide: INSOMNIA_COLLECTION_IMPORTER, useClass: InsomniaCollectionImporter },
		{
			provide: REGISTERED_IMPORTERS,
			useFactory: (
				openApiJsonImporter: OpenApiJsonImporter,
				openApiYamlImporter: OpenApiYamlImporter,
				curlImporter: CurlImporter,
				postmanCollectionImporter: PostmanCollectionImporter,
				insomniaCollectionImporter: InsomniaCollectionImporter,
			) => [
				openApiJsonImporter,
				openApiYamlImporter,
				curlImporter,
				postmanCollectionImporter,
				insomniaCollectionImporter,
			],
			inject: [
				OPENAPI_JSON_IMPORTER,
				OPENAPI_YAML_IMPORTER,
				CURL_IMPORTER,
				POSTMAN_COLLECTION_IMPORTER,
				INSOMNIA_COLLECTION_IMPORTER,
			],
		},
		{ provide: IMPORTER_REGISTRY, useClass: DefaultImporterRegistry },
	],
})
export class ImportsModule {}
