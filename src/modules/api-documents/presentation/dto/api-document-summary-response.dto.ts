import { ApiProperty } from '@nestjs/swagger';

/**
 * Active document summary plus raw OpenAPI JSON. The raw payload remains available because the
 * editor must round-trip valid OpenAPI without losing unsupported fields.
 */
export class ApiDocumentSummaryResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty({ format: 'uuid' })
	readonly sourceImportJobId!: string;

	@ApiProperty({ example: 1 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/\"api-document-revision-1\"' })
	readonly etag!: string;

	@ApiProperty({ example: 'Petstore API' })
	readonly title!: string;

	@ApiProperty({ example: '1.0.0' })
	readonly version!: string;

	@ApiProperty({ example: '3.1.0' })
	readonly openapiVersion!: string;

	@ApiProperty({ example: 12 })
	readonly pathCount!: number;

	@ApiProperty({ example: 5 })
	readonly schemaCount!: number;

	@ApiProperty({ format: 'date-time' })
	readonly importedAt!: string;

	@ApiProperty({ format: 'date-time' })
	readonly updatedAt!: string;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawDocument!: Record<string, unknown>;
}
