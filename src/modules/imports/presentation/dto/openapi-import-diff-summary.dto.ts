import { ApiProperty } from '@nestjs/swagger';

import { OpenApiImportChangeCountsDto } from './openapi-import-change-counts.dto';

/** High-level staged import diff summary. */
export class OpenApiImportDiffSummaryDto {
	@ApiProperty()
	readonly hasCurrentDocument!: boolean;

	@ApiProperty({ nullable: true, example: 4 })
	readonly currentRevision!: number | null;

	@ApiProperty({
		description:
			'If-Match value required when applying this import diff. Use this exact value for the apply request.',
		example: 'W/"api-document-revision-4"',
	})
	readonly applyPreconditionEtag!: string;

	@ApiProperty()
	readonly metadataChanged!: boolean;

	@ApiProperty({ type: OpenApiImportChangeCountsDto })
	readonly pathChanges!: OpenApiImportChangeCountsDto;

	@ApiProperty({ type: OpenApiImportChangeCountsDto })
	readonly operationChanges!: OpenApiImportChangeCountsDto;

	@ApiProperty({ type: OpenApiImportChangeCountsDto })
	readonly schemaChanges!: OpenApiImportChangeCountsDto;

	@ApiProperty({ type: OpenApiImportChangeCountsDto })
	readonly componentChanges!: OpenApiImportChangeCountsDto;

	@ApiProperty({ type: OpenApiImportChangeCountsDto })
	readonly webhookChanges!: OpenApiImportChangeCountsDto;
}
