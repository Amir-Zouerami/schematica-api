import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, Matches } from 'class-validator';

import type { ApiParameterLocation } from '@/modules/api-requests/domain/types/api-parameter-location.type';

/** Query DTO for deleting a parameter by its OpenAPI identity. */
export class DeleteApiParameterQueryDto {
	@ApiProperty({ example: '/users/{id}' })
	@IsString()
	@Matches(/^\//u, { message: 'path must start with a slash' })
	readonly path!: string;

	@ApiProperty({ example: 'id' })
	@IsString()
	readonly name!: string;

	@ApiProperty({ enum: ['query', 'header', 'path', 'cookie'] })
	@IsIn(['query', 'header', 'path', 'cookie'])
	readonly location!: ApiParameterLocation;
}
