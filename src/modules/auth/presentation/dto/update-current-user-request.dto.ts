import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateCurrentUserRequestDto {
	@ApiProperty({ example: 'Admin User', minLength: 1, maxLength: 120 })
	@IsString()
	@MinLength(1)
	@MaxLength(120)
	readonly displayName!: string;
}
