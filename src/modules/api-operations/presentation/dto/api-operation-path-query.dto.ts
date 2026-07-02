import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

/**
 * Query object used for operation routes. Path is a query string instead of a route segment because
 * OpenAPI paths contain slashes, braces, and sometimes characters that should not be route decoded.
 */
export class ApiOperationPathQueryDto {
	@ApiProperty({ example: '/users/{userId}' })
	@IsString()
	@Matches(/^\//, { message: 'path must start with /' })
	path!: string;
}
