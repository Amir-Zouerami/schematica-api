import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

/** Query values for deleting one named example. */
export class DeleteApiResponseExampleQueryDto {
	@ApiProperty({ example: '/users/{userId}' })
	@IsString()
	@Matches(/^\//, { message: 'path must start with /' })
	readonly path!: string;

	@ApiProperty({ example: 'application/json' })
	@IsString()
	readonly mediaType!: string;

	@ApiProperty({ example: 'not-found' })
	@IsString()
	readonly name!: string;
}
