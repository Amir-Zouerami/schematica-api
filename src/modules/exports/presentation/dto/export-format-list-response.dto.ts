import { ApiProperty } from '@nestjs/swagger';

import {
	exportFormats,
	type ExportFormat,
} from '@/modules/exports/domain/types/export-format.type';

export class ExportFormatListResponseDto {
	@ApiProperty({ enum: exportFormats, isArray: true })
	readonly formats!: readonly ExportFormat[];
}
