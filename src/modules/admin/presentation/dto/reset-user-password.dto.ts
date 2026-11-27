import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class ResetUserPasswordDto {
	@ApiProperty({ minLength: 10 })
	@IsString()
	@MinLength(10)
	@MaxLength(256)
	readonly password!: string;
}
