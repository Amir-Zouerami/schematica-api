import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ApiOperationResponseDto } from './api-operation-response.dto';

/**
 * Response/example read model for one API operation.
 */
export class ApiOperationResponseGroupDto {
	@ApiProperty({ example: '/users/{userId}' })
	readonly path!: string;

	@ApiProperty({ example: 'GET' })
	readonly method!: string;

	@ApiPropertyOptional({ example: 'getUserById' })
	readonly operationId?: string;

	@ApiPropertyOptional({ example: 'Get user by ID' })
	readonly summary?: string;

	@ApiProperty({ type: ApiOperationResponseDto, isArray: true })
	readonly responses!: readonly ApiOperationResponseDto[];
}
