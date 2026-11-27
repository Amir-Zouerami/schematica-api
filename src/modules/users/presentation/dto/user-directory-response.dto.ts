import { ApiProperty } from '@nestjs/swagger';

export class DirectoryUserDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty()
	readonly displayName!: string;

	@ApiProperty({ type: String, nullable: true, description: 'Hidden from guests.' })
	readonly email!: string | null;

	@ApiProperty()
	readonly active!: boolean;

	@ApiProperty()
	readonly hasPicture!: boolean;
}

export class UserDirectoryResponseDto {
	@ApiProperty({ type: [DirectoryUserDto] })
	readonly items!: readonly DirectoryUserDto[];
}
