import { ApiProperty } from '@nestjs/swagger';

/**
 * Warning shown during import preview. Warnings are intentionally non-blocking; structural errors
 * never reach this DTO because they fail before preview job creation.
 */
export class ImportWarningDto {
	@ApiProperty({ enum: ['warning'], example: 'warning' })
	readonly severity!: 'warning';

	@ApiProperty({ example: 'OPENAPI_NO_SERVERS' })
	readonly code!: string;

	@ApiProperty({ example: 'The document does not define any servers.' })
	readonly message!: string;

	@ApiProperty({ example: '$.servers' })
	readonly path!: string;
}
