import { ApiProperty } from '@nestjs/swagger';

import type { ImportJobStatus } from '@/modules/imports/domain/types/import-job-status.type';
import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';

import { ImportDocumentSummaryDto } from './import-document-summary.dto';

const importStatuses = ['previewed', 'applied'] as const;
const supportedImportFormats = [
	'openapi-json',
	'openapi-yaml',
	'curl',
	'postman-collection',
	'insomnia-collection',
	'tapa-archive',
] as const;

/** Import history row. */
export class ImportJobSummaryDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty({ enum: supportedImportFormats })
	readonly sourceFormat!: ImportSourceFormat;

	@ApiProperty({ enum: importStatuses })
	readonly status!: ImportJobStatus;

	@ApiProperty({ type: ImportDocumentSummaryDto })
	readonly summary!: ImportDocumentSummaryDto;

	@ApiProperty({ example: 1 })
	readonly warningCount!: number;

	@ApiProperty({ format: 'date-time' })
	readonly createdAt!: string;

	@ApiProperty({ format: 'date-time', nullable: true })
	readonly appliedAt!: string | null;
}
