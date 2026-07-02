import { Module } from '@nestjs/common';

import { IMPORT_JOB_REPOSITORY } from './application/tokens/imports.tokens';
import { JsonFileImportJobRepository } from './infrastructure/repositories/json-file-import-job.repository';

/** Import-job repository binding shared by import routes and workspace summaries without route cycles. */
@Module({
	providers: [{ provide: IMPORT_JOB_REPOSITORY, useClass: JsonFileImportJobRepository }],
	exports: [IMPORT_JOB_REPOSITORY],
})
export class ImportsPersistenceModule {}
