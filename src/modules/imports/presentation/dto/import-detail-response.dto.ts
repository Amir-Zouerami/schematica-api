import { ApiProperty } from '@nestjs/swagger';

import type { ImportJobStatus } from '@/modules/imports/domain/types/import-job-status.type';
import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';

import { ImportDocumentSummaryDto } from './import-document-summary.dto';
import { ImportEnvironmentSummaryDto } from './import-environments.dto';
import { ImportWarningDto } from './import-warning.dto';

const supportedImportFormats = [
	'openapi-json',
	'openapi-yaml',
	'curl',
	'postman-collection',
	'insomnia-collection',
	'tapa-archive',
] as const;
const importStatuses = ['previewed', 'applied'] as const;

/** Full import preview detail, including the exact normalized OpenAPI snapshot stored at preview. */
export class ImportDetailResponseDto {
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

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly normalizedDocument!: Record<string, unknown>;

	@ApiProperty({ type: ImportWarningDto, isArray: true })
	readonly warnings!: readonly ImportWarningDto[];

	@ApiProperty({ format: 'date-time' })
	readonly createdAt!: string;

	@ApiProperty({ format: 'date-time', nullable: true })
	readonly appliedAt!: string | null;

	@ApiProperty({ type: ImportEnvironmentSummaryDto, isArray: true })
	readonly environments!: readonly ImportEnvironmentSummaryDto[];
}
