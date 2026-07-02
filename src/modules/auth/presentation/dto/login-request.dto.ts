import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginRequestDto {
	@ApiProperty({ example: 'admin@example.com' })
	@IsEmail()
	email!: string;

	@ApiProperty()
	@IsString()
	@MinLength(1)
	@MaxLength(256)
	password!: string;
}
