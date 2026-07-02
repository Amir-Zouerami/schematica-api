import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString } from 'class-validator';

/**
 * Active document replacement payload. It accepts JSON or YAML and uses the same OpenAPI core parser
 * as imports, so manual editor saves follow the same structural/lint policy.
 */
export class UpdateApiDocumentDto {
	@ApiProperty({ enum: ['json', 'yaml'], example: 'json' })
	@IsIn(['json', 'yaml'])
	readonly sourceFormat!: 'json' | 'yaml';

	@ApiProperty({
		description:
			'OpenAPI JSON or YAML content to validate and save as the active project document.',
	})
	@IsString()
	readonly content!: string;
}
