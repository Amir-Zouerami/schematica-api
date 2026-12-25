import { ApiProperty } from '@nestjs/swagger';

/**
 * Transport summary for a normalized OpenAPI document. The full document is returned separately so
 * the UI can render previews without rebuilding metadata from raw JSON.
 */
export class ImportDocumentSummaryDto {
	@ApiProperty({ example: 'Schematica API' })
	readonly title!: string;

	@ApiProperty({ example: '1.0.0' })
	readonly version!: string;

	@ApiProperty({ enum: ['3.0', '3.1', '3.2'], example: '3.1' })
	readonly openapiVersion!: '3.0' | '3.1' | '3.2';

	@ApiProperty({ example: 12 })
	readonly pathCount!: number;

	@ApiProperty({ example: 27 })
	readonly operationCount!: number;
}
