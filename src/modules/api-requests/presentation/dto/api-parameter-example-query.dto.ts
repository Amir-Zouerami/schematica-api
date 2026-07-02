import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, Matches } from 'class-validator';

import type { ApiParameterLocation } from '@/modules/api-requests/domain/types/api-parameter-location.type';

/** Query DTO for identifying one named example under one operation parameter. */
export class ApiParameterExampleQueryDto {
	@ApiProperty({ example: '/users' })
	@IsString()
	@Matches(/^\//u, { message: 'path must start with a slash' })
	readonly path!: string;

	@ApiProperty({ example: 'filter' })
	@IsString()
	readonly parameterName!: string;

	@ApiProperty({ enum: ['query', 'header', 'path', 'cookie'] })
	@IsIn(['query', 'header', 'path', 'cookie'])
	readonly location!: ApiParameterLocation;

	@ApiProperty({ example: 'persian-filter' })
	@IsString()
	readonly name!: string;
}
