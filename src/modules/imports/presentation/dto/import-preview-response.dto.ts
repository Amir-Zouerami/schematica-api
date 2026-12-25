import { ApiProperty } from '@nestjs/swagger';

import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';

import { ImportDocumentSummaryDto } from './import-document-summary.dto';
import { ImportEnvironmentSummaryDto } from './import-environments.dto';
import { ImportWarningDto } from './import-warning.dto';
import { OpenApiImportDiffDto } from './openapi-import-diff.dto';

const supportedImportFormats = [
	'openapi-json',
	'openapi-yaml',
	'curl',
	'postman-collection',
	'insomnia-collection',
	'tapa-archive',
] as const;

/**
 * Preview response for staged imports. It includes a job ID because apply must reference the exact
 * normalized snapshot the user reviewed.
 */
export class ImportPreviewResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly importJobId!: string;

	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty({ enum: supportedImportFormats, example: 'openapi-json' })
	readonly sourceFormat!: ImportSourceFormat;

	@ApiProperty({ type: ImportDocumentSummaryDto })
	readonly summary!: ImportDocumentSummaryDto;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly normalizedDocument!: Record<string, unknown>;

	@ApiProperty({ type: ImportWarningDto, isArray: true })
	readonly warnings!: readonly ImportWarningDto[];

	@ApiProperty({ type: OpenApiImportDiffDto })
	readonly diff!: OpenApiImportDiffDto;

	@ApiProperty({
		type: ImportEnvironmentSummaryDto,
		isArray: true,
		description:
			'Environments the file carries. They are created when the import is applied by an owner of the project.',
	})
	readonly environments!: readonly ImportEnvironmentSummaryDto[];
}
