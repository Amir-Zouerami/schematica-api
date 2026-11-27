import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, MinLength } from 'class-validator';

import {
	type ImportSourceFormat,
	importSourceFormats,
} from '@/modules/imports/domain/types/import-source-format.type';

/**
 * HTTP payload for import preview. The controller remains format-agnostic; adding a new format means
 * registering another importer adapter and extending this transport-level allowlist.
 */
export class PreviewImportDto {
	@ApiProperty({ enum: importSourceFormats, example: 'openapi-json' })
	@IsIn(importSourceFormats)
	readonly sourceFormat!: ImportSourceFormat;

	@ApiProperty({ minLength: 2, description: 'Raw source content for the selected importer.' })
	@IsString()
	@MinLength(2)
	readonly content!: string;
}
