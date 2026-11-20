import { Module } from '@nestjs/common';

import { IMPORT_JOB_REPOSITORY } from './application/tokens/imports.tokens';
import { SqlImportJobRepository } from './infrastructure/repositories/sql-import-job.repository';

/** Import-job repository binding shared by import routes and workspace summaries without route cycles. */
@Module({
	providers: [{ provide: IMPORT_JOB_REPOSITORY, useClass: SqlImportJobRepository }],
	exports: [IMPORT_JOB_REPOSITORY],
})
export class ImportsPersistenceModule {}
