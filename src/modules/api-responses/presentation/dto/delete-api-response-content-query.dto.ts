import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

/** Query DTO for deleting one response content media type. */
export class DeleteApiResponseContentQueryDto {
	@ApiProperty({ example: '/users/{id}' })
	@IsString()
	@Matches(/^\//u, { message: 'path must start with a slash' })
	readonly path!: string;

	@ApiProperty({ example: 'application/json' })
	@IsString()
	readonly mediaType!: string;
}
