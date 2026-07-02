import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

/** Query string used for operation detail lookup because OpenAPI paths contain slashes. */
export class ApiDocsOperationPathQueryDto {
	@ApiProperty({ example: '/users/{id}' })
	@IsString()
	@MinLength(1)
	path!: string;
}
