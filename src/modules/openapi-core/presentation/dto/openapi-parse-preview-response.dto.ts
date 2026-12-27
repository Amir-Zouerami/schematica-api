import { ApiProperty } from '@nestjs/swagger';

/**
 * Preview response intentionally exposes metadata and warnings only. Persisted IDs appear later in
 * the import-apply stage so parsing remains safely repeatable.
 */
export class OpenApiParsePreviewResponseDto {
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

	@ApiProperty({ type: 'array', items: { type: 'object' } })
	readonly warnings!: readonly Record<string, unknown>[];
}
