import { ApiProperty } from '@nestjs/swagger';

import {
	importSourceFormats,
	type ImportSourceFormat,
} from '@/modules/imports/domain/types/import-source-format.type';

export class ImportFormatListResponseDto {
	@ApiProperty({ enum: importSourceFormats, isArray: true })
	readonly formats!: readonly ImportSourceFormat[];
}
