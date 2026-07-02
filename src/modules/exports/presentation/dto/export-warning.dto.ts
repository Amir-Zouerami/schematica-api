import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Transport warning emitted when an exporter preserves data imperfectly or uses a target-format
 * workaround. The export still succeeds and the UI should surface these warnings beside the file.
 */
export class ExportWarningDto {
	@ApiProperty()
	readonly code!: string;

	@ApiProperty()
	readonly message!: string;

	@ApiPropertyOptional()
	readonly path?: string;
}
