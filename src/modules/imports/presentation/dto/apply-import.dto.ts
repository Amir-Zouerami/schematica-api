import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, ValidateNested } from 'class-validator';

import type { ImportApplyMode } from '@/modules/imports/domain/types/import-apply-mode.type';

import { ImportApplySelectionDto } from './import-apply-selection.dto';

const importApplyModes = ['replace', 'merge'] as const;

/** Options for applying a staged import. */
export class ApplyImportDto {
	@ApiPropertyOptional({ enum: importApplyModes, default: 'replace' })
	@IsOptional()
	@IsIn(importApplyModes)
	readonly mode?: ImportApplyMode;

	@ApiPropertyOptional({
		default: false,
		description: 'Only used in merge mode. Deletes current keys missing from the import.',
	})
	@IsOptional()
	@IsBoolean()
	readonly deleteMissing?: boolean;

	@ApiPropertyOptional({
		type: ImportApplySelectionDto,
		description: 'Optional subset of the staged import to merge into the current document.',
	})
	@IsOptional()
	@ValidateNested()
	@Type(() => ImportApplySelectionDto)
	readonly selection?: ImportApplySelectionDto;
}
