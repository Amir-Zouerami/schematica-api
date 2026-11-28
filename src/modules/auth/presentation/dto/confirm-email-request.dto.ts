import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class ConfirmEmailRequestDto {
	@ApiProperty()
	@IsString()
	@MaxLength(200)
	readonly token!: string;
}
