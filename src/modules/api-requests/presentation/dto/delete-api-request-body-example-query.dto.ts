import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

/** Query values for deleting one named requestBody example. */
export class DeleteApiRequestBodyExampleQueryDto {
	@ApiProperty({ example: '/users' })
	@IsString()
	@Matches(/^\//, { message: 'path must start with /' })
	readonly path!: string;

	@ApiProperty({ example: 'application/json' })
	@IsString()
	readonly mediaType!: string;

	@ApiProperty({ example: 'create-user' })
	@IsString()
	readonly name!: string;
}
