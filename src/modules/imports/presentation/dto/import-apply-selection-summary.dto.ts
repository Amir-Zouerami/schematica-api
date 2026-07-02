import { ApiProperty } from '@nestjs/swagger';

/** Compact summary of the import diff subset applied by the user. */
export class ImportApplySelectionSummaryDto {
	@ApiProperty()
	readonly selected!: boolean;

	@ApiProperty()
	readonly includeMetadata!: boolean;

	@ApiProperty({ example: 2 })
	readonly pathCount!: number;

	@ApiProperty({ example: 3 })
	readonly operationCount!: number;

	@ApiProperty({ example: 4 })
	readonly schemaCount!: number;

	@ApiProperty({ example: 5 })
	readonly componentCount!: number;

	@ApiProperty({ example: 1 })
	readonly webhookCount!: number;
}
