import { ApiProperty } from '@nestjs/swagger';

import { ExportMetadataDto } from './export-metadata.dto';
import { ExportWarningDto } from './export-warning.dto';

/**
 * Export response returns file content directly for now. Later binary/desktop release surfaces can
 * write the same content to disk without changing exporter plugins.
 */
export class ExportApiDocumentResponseDto {
	@ApiProperty()
	readonly exportJobId!: string;

	@ApiProperty()
	readonly createdAt!: string;

	@ApiProperty()
	readonly format!: string;

	@ApiProperty()
	readonly fileName!: string;

	@ApiProperty()
	readonly contentType!: string;

	@ApiProperty()
	readonly content!: string;

	@ApiProperty({ type: [ExportWarningDto] })
	readonly warnings!: readonly ExportWarningDto[];

	@ApiProperty({ type: ExportMetadataDto })
	readonly metadata!: ExportMetadataDto;
}
