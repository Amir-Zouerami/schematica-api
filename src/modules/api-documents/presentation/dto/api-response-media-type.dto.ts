import { ApiProperty } from '@nestjs/swagger';

import { ApiResponseExampleDto } from './api-response-example.dto';

/**
 * One response content entry. Multiple examples are nested here to match the OpenAPI object model.
 */
export class ApiResponseMediaTypeDto {
	@ApiProperty({ example: 'application/json' })
	readonly mediaType!: string;

	@ApiProperty({ example: true })
	readonly hasSchema!: boolean;

	@ApiProperty({ type: ApiResponseExampleDto, isArray: true })
	readonly examples!: readonly ApiResponseExampleDto[];
}
