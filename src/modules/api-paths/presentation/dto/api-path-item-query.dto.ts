import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class ApiPathItemQueryDto {
	@ApiProperty({ example: '/users/{userId}' })
	@IsString()
	@Matches(/^\//, { message: 'path must start with /' })
	readonly path!: string;
}
