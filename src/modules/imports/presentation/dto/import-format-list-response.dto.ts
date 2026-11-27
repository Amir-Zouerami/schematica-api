import { ApiProperty } from '@nestjs/swagger';

import {
	type ImportSourceFormat,
	importSourceFormats,
} from '@/modules/imports/domain/types/import-source-format.type';

export class ImportFormatListResponseDto {
	@ApiProperty({ enum: importSourceFormats, isArray: true })
	readonly formats!: readonly ImportSourceFormat[];
}
