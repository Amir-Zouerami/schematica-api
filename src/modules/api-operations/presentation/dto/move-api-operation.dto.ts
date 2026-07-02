import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, Matches } from 'class-validator';

import { apiOperationMethods } from '@/modules/api-operations/domain/types/api-operation-method.type';

/** Request body for moving an operation to a new OpenAPI path and method. */
export class MoveApiOperationDto {
	@ApiProperty({ example: '/accounts/{accountId}' })
	@IsString()
	@Matches(/^\//, { message: 'path must start with /' })
	path!: string;

	@ApiProperty({ enum: apiOperationMethods, example: 'get' })
	@IsString()
	@IsIn([...apiOperationMethods])
	method!: string;
}
