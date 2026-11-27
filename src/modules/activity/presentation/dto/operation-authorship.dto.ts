import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class OperationAuthorshipQueryDto {
	@ApiProperty({ example: 'get' })
	@IsString()
	@Matches(/^[a-z]+$/, { message: 'method must be a lowercase HTTP method' })
	method!: string;

	@ApiProperty({ example: '/users/{userId}' })
	@IsString()
	@Matches(/^\//, { message: 'path must start with /' })
	path!: string;
}

export class AuthorshipDto {
	@ApiProperty({ type: String, nullable: true })
	readonly userId!: string | null;

	@ApiProperty({ type: String, nullable: true })
	readonly displayName!: string | null;

	@ApiProperty({ format: 'date-time' })
	readonly at!: string;
}

export class OperationAuthorshipResponseDto {
	@ApiProperty({ type: AuthorshipDto, nullable: true })
	readonly createdBy!: AuthorshipDto | null;

	@ApiProperty({ type: AuthorshipDto, nullable: true })
	readonly updatedBy!: AuthorshipDto | null;
}
