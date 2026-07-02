import { ApiProperty } from '@nestjs/swagger';

/** Compact export history row. Generated content is intentionally omitted from list responses. */
export class ExportJobSummaryDto {
	@ApiProperty()
	readonly id!: string;

	@ApiProperty()
	readonly projectId!: string;

	@ApiProperty()
	readonly actorUserId!: string;

	@ApiProperty({ enum: ['completed'] })
	readonly status!: 'completed';

	@ApiProperty()
	readonly format!: string;

	@ApiProperty()
	readonly fileName!: string;

	@ApiProperty()
	readonly contentType!: string;

	@ApiProperty()
	readonly warningCount!: number;

	@ApiProperty()
	readonly operationCount!: number;

	@ApiProperty()
	readonly generatedAt!: string;

	@ApiProperty({ example: 4 })
	readonly sourceDocumentRevision!: number;

	@ApiProperty({ example: 'W/\"api-document-revision-4\"' })
	readonly sourceDocumentEtag!: string;

	@ApiProperty()
	readonly createdAt!: string;
}
