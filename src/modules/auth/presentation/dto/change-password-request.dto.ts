import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class ChangePasswordRequestDto {
	@ApiProperty({ minLength: 10, maxLength: 256 })
	@IsString()
	@MinLength(10)
	@MaxLength(256)
	readonly currentPassword!: string;

	@ApiProperty({ minLength: 10, maxLength: 256 })
	@IsString()
	@MinLength(10)
	@MaxLength(256)
	readonly newPassword!: string;
}
