import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

/** Query DTO for identifying an OpenAPI path without putting slash-heavy paths in route params. */
export class ApiRequestPathQueryDto {
	@ApiProperty({ example: '/users/{id}' })
	@IsString()
	@Matches(/^\//u, { message: 'path must start with a slash' })
	readonly path!: string;
}
