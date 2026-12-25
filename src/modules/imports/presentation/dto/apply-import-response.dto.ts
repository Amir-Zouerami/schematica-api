import { ApiProperty } from '@nestjs/swagger';

import type { ImportApplyMode } from '@/modules/imports/domain/types/import-apply-mode.type';

import { ImportApplySelectionSummaryDto } from './import-apply-selection-summary.dto';
import { ImportDocumentSummaryDto } from './import-document-summary.dto';
import { ImportEnvironmentOutcomeDto } from './import-environments.dto';
import { OpenApiImportDiffDto } from './openapi-import-diff.dto';

/**
 * Response returned after a staged import becomes the current API document for a project.
 */
export class ApplyImportResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty({ format: 'uuid' })
	readonly importJobId!: string;

	@ApiProperty({ format: 'date-time' })
	readonly importedAt!: string;

	@ApiProperty({ enum: ['replace', 'merge'] })
	readonly mode!: ImportApplyMode;

	@ApiProperty()
	readonly deleteMissing!: boolean;

	@ApiProperty({ type: ImportApplySelectionSummaryDto })
	readonly selection!: ImportApplySelectionSummaryDto;

	@ApiProperty({ example: 4 })
	readonly revision!: number;

	@ApiProperty({
		description: 'ETag for the newly active API document revision.',
		example: 'W/"api-document-revision-4"',
	})
	readonly etag!: string;

	@ApiProperty({ type: ImportDocumentSummaryDto })
	readonly summary!: ImportDocumentSummaryDto;

	@ApiProperty({ type: OpenApiImportDiffDto })
	readonly diff!: OpenApiImportDiffDto;

	@ApiProperty({ type: ImportEnvironmentOutcomeDto })
	readonly environments!: ImportEnvironmentOutcomeDto;
}
