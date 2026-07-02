import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Matches } from 'class-validator';

import { apiOperationMethods } from '@/modules/api-operations/domain/types/api-operation-method.type';

/** Request body for copying an existing operation to a new path and method. */
export class DuplicateApiOperationDto {
	@ApiProperty({ example: '/accounts/{accountId}' })
	@IsString()
	@Matches(/^\//, { message: 'path must start with /' })
	path!: string;

	@ApiProperty({ enum: apiOperationMethods, example: 'get' })
	@IsString()
	@IsIn([...apiOperationMethods])
	method!: string;

	@ApiPropertyOptional({ example: 'getAccount' })
	@IsOptional()
	@IsString()
	operationId?: string | null;

	@ApiPropertyOptional({ example: 'Get account' })
	@IsOptional()
	@IsString()
	summary?: string | null;
}
