import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterRequestDto {
	@ApiProperty({ example: 'admin@example.com' })
	@IsEmail()
	email!: string;

	@ApiProperty({ example: 'Admin User' })
	@IsString()
	@MinLength(1)
	@MaxLength(120)
	displayName!: string;

	@ApiProperty({ minLength: 10 })
	@IsString()
	@MinLength(10)
	@MaxLength(256)
	password!: string;
}
