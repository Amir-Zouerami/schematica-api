import { ApiProperty } from '@nestjs/swagger';

import { ApiResponseMediaTypeDto } from './api-response-media-type.dto';

/**
 * One OpenAPI response object under an operation status code. Duplicate status-code examples should
 * appear under mediaTypes[].examples, not as duplicate response rows.
 */
export class ApiOperationResponseDto {
	@ApiProperty({ example: '500' })
	readonly statusCode!: string;

	@ApiProperty({ example: 'Internal server error' })
	readonly description!: string;

	@ApiProperty({ type: String, isArray: true, example: ['Retry-After'] })
	readonly headerNames!: readonly string[];

	@ApiProperty({ type: ApiResponseMediaTypeDto, isArray: true })
	readonly mediaTypes!: readonly ApiResponseMediaTypeDto[];
}
