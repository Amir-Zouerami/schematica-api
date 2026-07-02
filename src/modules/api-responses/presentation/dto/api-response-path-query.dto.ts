import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

/** Query object for OpenAPI operation paths, which cannot safely be path route segments. */
export class ApiResponsePathQueryDto {
	@ApiProperty({ example: '/users/{userId}' })
	@IsString()
	@Matches(/^\//, { message: 'path must start with /' })
	readonly path!: string;
}
