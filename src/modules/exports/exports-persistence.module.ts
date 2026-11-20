import { Module } from '@nestjs/common';

import { EXPORT_JOB_REPOSITORY } from './application/tokens/exports.tokens';
import { SqlExportJobRepository } from './infrastructure/repositories/sql-export-job.repository';

/** Export-job repository binding shared by export routes and project deletion without route cycles. */
@Module({
	providers: [{ provide: EXPORT_JOB_REPOSITORY, useClass: SqlExportJobRepository }],
	exports: [EXPORT_JOB_REPOSITORY],
})
export class ExportsPersistenceModule {}
