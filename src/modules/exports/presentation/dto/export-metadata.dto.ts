import { ApiProperty } from '@nestjs/swagger';

/**
 * Stable export metadata shown in download dialogs and future export history. It avoids the frontend
 * needing to parse generated JSON just to display basic file context.
 */
export class ExportMetadataDto {
	@ApiProperty()
	readonly title!: string;

	@ApiProperty()
	readonly version!: string;

	@ApiProperty()
	readonly operationCount!: number;

	@ApiProperty()
	readonly generatedAt!: string;

	@ApiProperty({ example: 4 })
	readonly sourceDocumentRevision!: number;

	@ApiProperty({ example: 'W/\"api-document-revision-4\"' })
	readonly sourceDocumentEtag!: string;
}
