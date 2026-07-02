import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

/** Query DTO for identifying a requestBody media type under one operation. */
export class ApiRequestEncodingQueryDto {
	@ApiProperty({ example: '/users' })
	@IsString()
	@Matches(/^\//u, { message: 'path must start with a slash' })
	readonly path!: string;

	@ApiProperty({ example: 'multipart/form-data' })
	@IsString()
	readonly mediaType!: string;
}
