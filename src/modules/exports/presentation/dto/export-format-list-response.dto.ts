import { ApiProperty } from '@nestjs/swagger';

import {
	type ExportFormat,
	exportFormats,
} from '@/modules/exports/domain/types/export-format.type';

export class ExportFormatListResponseDto {
	@ApiProperty({ enum: exportFormats, isArray: true })
	readonly formats!: readonly ExportFormat[];
}
