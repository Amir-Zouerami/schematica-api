import { Module } from '@nestjs/common';

import { API_DOCUMENT_REPOSITORY } from './application/tokens/api-documents.tokens';
import { JsonFileApiDocumentRepository } from './infrastructure/repositories/json-file-api-document.repository';

/**
 * Persistence-only API document bindings. Editor, viewer, import, export, and workspace modules use
 * this module when they need document storage without importing HTTP controllers and route use-cases.
 */
@Module({
	providers: [{ provide: API_DOCUMENT_REPOSITORY, useClass: JsonFileApiDocumentRepository }],
	exports: [API_DOCUMENT_REPOSITORY],
})
export class ApiDocumentsPersistenceModule {}
